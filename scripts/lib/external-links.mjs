// Pure helpers for scripts/check-external-links.mjs. Kept dependency-free so
// tests/external-links.test.mjs can exercise them offline.

export const HREF_RE = /\bhref=["']([^"']+)["']/gi

export function extractHrefs(html) {
  const out = new Set()
  for (const match of html.matchAll(HREF_RE)) {
    const href = match[1].trim()
    if (href) out.add(href)
  }
  return [...out]
}

export function isExternalHttp(url) {
  return /^https?:\/\//i.test(url)
}

/**
 * Parse a github.com/limnifs/<repo>[/...] URL into a checkable shape.
 * Returns null for non-GitHub URLs and for github.com URLs outside /limnifs/.
 */
export function parseLimnifsGithubUrl(rawUrl) {
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.hostname.toLowerCase() !== 'github.com') return null
  const parts = url.pathname.split('/').filter(Boolean).map((p) => decodeURIComponent(p))
  if (parts.length < 1 || parts[0] !== 'limnifs') return null
  const baseFragment = url.hash.replace(/^#/, '')
  if (parts.length === 1) {
    return { repo: null, kind: 'org', path: '', fragment: baseFragment }
  }
  let repo = parts[1]
  let kind = 'repo'
  let rest = parts.slice(2)
  if (repo.endsWith('.git')) {
    repo = repo.slice(0, -4)
    kind = 'git'
    rest = []
  }
  if (!/^[A-Za-z0-9._-]+$/.test(repo)) return null

  const base = { repo, fragment: url.hash.replace(/^#/, '') }
  if (rest.length === 0) return { ...base, kind, path: '' }

  const head = rest[0]
  if (head === 'blob' || head === 'tree') {
    if (rest.length < 2) return null
    const ref = rest[1]
    const path = rest.slice(2).join('/')
    return {
      ...base,
      kind: head === 'blob' ? 'file' : 'dir',
      ref,
      path,
      rawUrl: `https://raw.githubusercontent.com/limnifs/${repo}/${ref}/${path}`,
    }
  }
  if (head === 'issues' || head === 'pull' || head === 'pulls') {
    const number = rest[1]
    if (number && /^\d+$/.test(number)) {
      return { ...base, kind: 'issue', number: Number(number) }
    }
    return { ...base, kind: 'issues' }
  }
  if (head === 'releases') return { ...base, kind: 'releases' }
  if (head === 'compare') return { ...base, kind: 'compare', spec: rest.slice(1).join('/') }
  if (head === 'discussions') return { ...base, kind: 'discussions', number: rest[1] ?? null }
  if (head === 'archive' || head === 'raw' || head === 'commits' || head === 'actions' || head === 'pulls') {
    return { ...base, kind: 'other', path: rest.join('/') }
  }
  return { ...base, kind: 'other', path: rest.join('/') }
}

// GitHub heading slugs (github-slugger): lowercase, drop punctuation, spaces
// become hyphens, keep unicode letters/digits plus - and _. Duplicates get a
// -1, -2 suffix.
export function githubHeadingSlug(text) {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[*_~]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

export function headingSlugs(markdown) {
  const seen = new Map()
  const slugs = new Set()
  const hashIds = new Set()
  let inFence = false
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const heading = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) {
      const base = githubHeadingSlug(heading[1])
      const count = seen.get(base) ?? 0
      seen.set(base, count + 1)
      slugs.add(count === 0 ? base : `${base}-${count}`)
      continue
    }
    for (const m of line.matchAll(/\b(?:id|name)=["']([^"']+)["']/g)) {
      hashIds.add(m[1])
      hashIds.add(m[1].toLowerCase())
    }
  }
  return { slugs, hashIds }
}

/**
 * Decide whether a GitHub blob fragment resolves.
 *   - L123 / L12-L20: line anchors, valid when the line count covers them.
 *   - otherwise: a heading slug or an explicit HTML id/name.
 * Returns 'ok', 'broken', or 'unverifiable' (e.g. fragment on a non-text file).
 */
export function checkGithubFragment(fragment, rawText, isText) {
  if (!fragment) return 'ok'
  let decoded
  try {
    decoded = decodeURIComponent(fragment)
  } catch {
    decoded = fragment
  }
  const lines = rawText.split('\n')
  const lineAnchor = /^L(\d+)(?:-L(\d+))?$/.exec(decoded)
  if (lineAnchor) {
    const start = Number(lineAnchor[1])
    const end = lineAnchor[2] ? Number(lineAnchor[2]) : start
    return start >= 1 && end >= start && end <= lines.length ? 'ok' : 'broken'
  }
  if (!isText) return 'unverifiable'
  const { slugs, hashIds } = headingSlugs(rawText)
  if (slugs.has(decoded) || hashIds.has(decoded)) return 'ok'
  return 'broken'
}

export function isTextPath(path) {
  return /\.(md|mdx|markdown|txt|rs|toml|json|ya?ml|sh|py|js|mjs|ts|astro|html?|css|csv|xml)$/i.test(path)
}
