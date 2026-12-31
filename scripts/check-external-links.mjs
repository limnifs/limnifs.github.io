#!/usr/bin/env node
// Check the external documentation links used by the built site.
//
//   node scripts/check-external-links.mjs [--site-dir dist]
//        [--timeout 10000] [--concurrency 4] [--max-links 300]
//        [--all] [--summary-file path] [--report-only] [--json]
//
// By default only github.com/limnifs/* links are checked (the repository
// docs, issues, releases and compare views the audience/use-case pages link
// to). GitHub blob/tree links are validated by path (GitHub API when
// GITHUB_TOKEN is set, the github.com URL otherwise) and blob anchors are
// checked against the raw file's heading slugs or line count.
//
// Exit code 0 when every checked link resolves (or is unverifiable because
// of rate limiting/network), 1 when a link is broken. The scheduled workflow
// runs it non-blocking and posts the result to the job summary.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  checkGithubFragment,
  extractHrefs,
  isExternalHttp,
  isTextPath,
  parseLimnifsGithubUrl,
} from './lib/external-links.mjs'

const { values: opts } = parseArgs({
  options: {
    'site-dir': { type: 'string', default: 'dist' },
    timeout: { type: 'string', default: '10000' },
    concurrency: { type: 'string', default: '4' },
    'max-links': { type: 'string', default: '300' },
    all: { type: 'boolean', default: false },
    'summary-file': { type: 'string' },
    'report-only': { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
})

if (opts.help) {
  console.log(`Usage: node scripts/check-external-links.mjs [options]

Options:
  --site-dir <dir>     Built site directory (default: dist)
  --timeout <ms>       Per-request timeout (default: 10000)
  --concurrency <n>    Parallel requests (default: 4)
  --max-links <n>      Cap on checked links (default: 300)
  --all                Check every external http(s) link, not only github.com/limnifs/*
  --summary-file <p>   Write a Markdown job-summary file
  --report-only        Always exit 0 (report broken links without failing)
  --json               Emit JSON
  -h, --help           Show this help`)
  process.exit(0)
}

const SITE_DIR = resolve(opts['site-dir'])
const TIMEOUT_MS = Number(opts.timeout)
const CONCURRENCY = Math.max(1, Number(opts.concurrency))
const MAX_LINKS = Math.max(1, Number(opts['max-links']))
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const USE_API = Boolean(TOKEN)

function collectHtmlFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectHtmlFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full)
  }
  return out.sort()
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchWithTimeout(url, init = {}) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...init,
  })
  return res
}

async function fetchWithRetry(url, init = {}, attempts = 3) {
  let lastError
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetchWithTimeout(url, init)
      if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
        const retryAfter = Number(res.headers.get('retry-after') || '0')
        if (i < attempts - 1) {
          await sleep(Math.min(10_000, (retryAfter || 1 + i * 2) * 1000))
          continue
        }
      }
      return res
    } catch (error) {
      lastError = error
      if (i < attempts - 1) await sleep(1000 * (i + 1))
    }
  }
  throw lastError
}

function apiHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${TOKEN}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'limnifs-site-link-check',
  }
}

async function githubApi(path) {
  const res = await fetchWithRetry(`https://api.github.com${path}`, { headers: apiHeaders() })
  await res.arrayBuffer().catch(() => {})
  return { status: res.status, rateLimited: res.status === 429 || res.headers.get('x-ratelimit-remaining') === '0' }
}

async function htmlStatus(url) {
  const res = await fetchWithRetry(url, {
    headers: { 'User-Agent': 'limnifs-site-link-check', Accept: 'text/html' },
  })
  await res.arrayBuffer().catch(() => {})
  return { status: res.status }
}

const linkCache = new Map()

async function checkLimnifsLink(parsed, rawUrl) {
  const cacheKey = `${parsed.kind}:${parsed.repo ?? ''}:${parsed.path ?? ''}:${parsed.ref ?? ''}:${parsed.number ?? ''}:${parsed.spec ?? ''}:${parsed.fragment}`
  if (linkCache.has(cacheKey)) return linkCache.get(cacheKey)
  const result = await checkLimnifsLinkUncached(parsed, rawUrl)
  linkCache.set(cacheKey, result)
  return result
}

async function checkLimnifsLinkUncached(parsed, rawUrl) {
  try {
    if (parsed.kind === 'org') {
      const r = USE_API ? await githubApi('/orgs/limnifs') : await htmlStatus('https://github.com/limnifs')
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'repo' || parsed.kind === 'git') {
      const r = USE_API
        ? await githubApi(`/repos/limnifs/${parsed.repo}`)
        : await htmlStatus(`https://github.com/limnifs/${parsed.repo}`)
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'issue') {
      const r = USE_API
        ? await githubApi(`/repos/limnifs/${parsed.repo}/issues/${parsed.number}`)
        : await htmlStatus(`https://github.com/limnifs/${parsed.repo}/issues/${parsed.number}`)
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'issues' || parsed.kind === 'discussions') {
      const r = USE_API
        ? await githubApi(`/repos/limnifs/${parsed.repo}`)
        : await htmlStatus(rawUrl)
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'releases') {
      const r = USE_API
        ? await githubApi(`/repos/limnifs/${parsed.repo}/releases?per_page=1`)
        : await htmlStatus(rawUrl)
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'compare') {
      const r = USE_API
        ? await githubApi(`/repos/limnifs/${parsed.repo}/compare/${parsed.spec}`)
        : await htmlStatus(rawUrl)
      return r.status === 200
        ? { status: 'ok', detail: '200' }
        : { status: 'broken', detail: `HTTP ${r.status}` }
    }
    if (parsed.kind === 'file' || parsed.kind === 'dir') {
      if (!parsed.path) {
        // /blob/<ref> or /tree/<ref> with no path: the ref itself
        const r = USE_API
          ? await githubApi(`/repos/limnifs/${parsed.repo}/commits/${encodeURIComponent(parsed.ref)}`)
          : await htmlStatus(rawUrl)
        return r.status === 200
          ? { status: 'ok', detail: '200' }
          : { status: 'broken', detail: `HTTP ${r.status}` }
      }
      if (USE_API) {
        const r = await githubApi(
          `/repos/limnifs/${parsed.repo}/contents/${encodeURIComponent(parsed.path).replace(/%2F/g, '/')}?ref=${encodeURIComponent(parsed.ref)}`,
        )
        if (r.rateLimited) {
          return { status: 'unverifiable', detail: 'GitHub API rate limit reached' }
        }
        if (r.status !== 200) {
          return { status: 'broken', detail: `HTTP ${r.status}` }
        }
      } else {
        const r = await htmlStatus(rawUrl)
        if (r.status !== 200) return { status: 'broken', detail: `HTTP ${r.status}` }
      }
      if (parsed.kind === 'file' && parsed.fragment) {
        // Anchors: fetch the raw file and check the fragment against heading
        // slugs or line numbers. GitHub blob links to binary files cannot be
        // anchor-checked.
        const raw = await fetchWithRetry(parsed.rawUrl, {
          headers: { 'User-Agent': 'limnifs-site-link-check' },
        })
        if (raw.status !== 200) {
          return { status: 'ok', detail: 'file exists; anchor unverifiable' }
        }
        const text = await raw.text()
        const verdict = checkGithubFragment(parsed.fragment, text, isTextPath(parsed.path))
        if (verdict === 'ok') return { status: 'ok', detail: '200; anchor ok' }
        if (verdict === 'unverifiable') {
          return { status: 'ok', detail: 'file exists; anchor unverifiable' }
        }
        return { status: 'broken', detail: `anchor #${parsed.fragment} not found in ${parsed.path}` }
      }
      return { status: 'ok', detail: '200' }
    }
    // other github.com/limnifs/... paths
    const r = await htmlStatus(rawUrl)
    return r.status === 200
      ? { status: 'ok', detail: '200' }
      : { status: 'broken', detail: `HTTP ${r.status}` }
  } catch (error) {
    return { status: 'unverifiable', detail: `${error.name}: ${error.message}` }
  }
}

async function checkOtherLink(rawUrl) {
  try {
    const res = await fetchWithRetry(rawUrl, {
      headers: { 'User-Agent': 'limnifs-site-link-check' },
    })
    await res.arrayBuffer().catch(() => {})
    if (res.status >= 200 && res.status < 400) return { status: 'ok', detail: `HTTP ${res.status}` }
    if (res.status === 429 || res.status >= 500) {
      return { status: 'unverifiable', detail: `HTTP ${res.status}` }
    }
    return { status: 'broken', detail: `HTTP ${res.status}` }
  } catch (error) {
    return { status: 'unverifiable', detail: `${error.name}: ${error.message}` }
  }
}

async function main() {
  if (!existsSync(SITE_DIR)) {
    console.error(`check-external-links: site directory not found: ${SITE_DIR} (run \`npm run build\` first)`)
    process.exit(2)
  }

  const htmlFiles = collectHtmlFiles(SITE_DIR)
  /** @type {Map<string, {pages: Set<string>, parsed: object|null}>} */
  const links = new Map()
  let ignoredExternal = 0
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8')
    const page = relative(SITE_DIR, file)
    for (const href of extractHrefs(html)) {
      if (!isExternalHttp(href)) continue
      const parsed = parseLimnifsGithubUrl(href)
      if (!opts.all && !parsed) {
        ignoredExternal += 1
        continue
      }
      let entry = links.get(href)
      if (!entry) {
        entry = { pages: new Set(), parsed }
        links.set(href, entry)
      }
      if (entry.pages.size < 5) entry.pages.add(page)
    }
  }

  const allUrls = [...links.keys()]
  const urls = allUrls.slice(0, MAX_LINKS)
  const truncated = allUrls.length > MAX_LINKS

  const results = new Array(urls.length)
  let next = 0
  async function worker() {
    for (;;) {
      const i = next
      next += 1
      if (i >= urls.length) return
      const url = urls[i]
      const entry = links.get(url)
      results[i] = {
        url,
        pages: [...entry.pages],
        ...(entry.parsed ? await checkLimnifsLink(entry.parsed, url) : await checkOtherLink(url)),
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length || 1) }, worker))

  const broken = results.filter((r) => r.status === 'broken')
  const unverifiable = results.filter((r) => r.status === 'unverifiable')
  const ok = results.filter((r) => r.status === 'ok')

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          site_dir: SITE_DIR,
          pages: htmlFiles.length,
          checked: results.length,
          ok: ok.length,
          broken: broken.length,
          unverifiable: unverifiable.length,
          ignored_external: ignoredExternal,
          truncated,
          auth: USE_API ? 'github-token' : 'anonymous',
          results,
        },
        null,
        2,
      ),
    )
  } else {
    console.log(
      `check-external-links: ${results.length} link(s) from ${htmlFiles.length} page(s): ` +
        `${ok.length} ok, ${broken.length} broken, ${unverifiable.length} unverifiable` +
        `${truncated ? ` (capped at ${MAX_LINKS} of ${allUrls.length})` : ''}` +
        `${opts.all ? '' : `; ${ignoredExternal} non-limnifs external link(s) skipped`}`,
    )
    for (const r of broken) {
      console.log(`  BROKEN ${r.url} — ${r.detail} (pages: ${r.pages.join(', ')})`)
    }
    for (const r of unverifiable) {
      console.log(`  UNVERIFIABLE ${r.url} — ${r.detail}`)
    }
  }

  if (opts['summary-file']) {
    const lines = []
    lines.push('## External documentation link check (informational)')
    lines.push('')
    lines.push(
      `Checked **${results.length}** link(s) from ${htmlFiles.length} built page(s): ` +
        `${ok.length} ok, **${broken.length} broken**, ${unverifiable.length} unverifiable` +
        `${truncated ? ` (capped at ${MAX_LINKS} of ${allUrls.length})` : ''}.`,
    )
    lines.push('')
    lines.push(`Scope: ${opts.all ? 'all external http(s) links' : 'github.com/limnifs/* links'} · auth: ${USE_API ? 'GITHUB_TOKEN' : 'anonymous'}.`)
    lines.push('')
    if (broken.length) {
      lines.push('| Broken link | Detail | Pages |')
      lines.push('|---|---|---|')
      for (const r of broken) {
        lines.push(`| ${r.url} | ${r.detail.replace(/\|/g, '\\|')} | ${r.pages.join(', ')} |`)
      }
      lines.push('')
    }
    if (unverifiable.length) {
      lines.push('### Unverifiable')
      lines.push('')
      for (const r of unverifiable) lines.push(`- ${r.url} — ${r.detail}`)
      lines.push('')
    }
    lines.push(
      'Run locally with `npm run build && node scripts/check-external-links.mjs`. ' +
        'If a doc path moved in limnifs/limnifs, update the link in the site source.',
    )
    writeFileSync(opts['summary-file'], `${lines.join('\n')}\n`)
  }

  if (broken.length > 0 && !opts['report-only']) process.exit(1)
}

main().catch((error) => {
  console.error(`check-external-links: ${error.stack || error.message}`)
  process.exit(2)
})
