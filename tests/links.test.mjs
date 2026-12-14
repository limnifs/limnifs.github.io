import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import test from 'node:test'

const DIST_DIR = resolve('dist')
const EXTERNAL_OR_NON_PATH_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i
const HREF_RE = /\bhref=["']([^"']+)["']/gi

function collectHtmlFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...collectHtmlFiles(full))
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full)
    }
  }
  return out.sort()
}

function isFile(path) {
  return existsSync(path) && statSync(path).isFile()
}

function resolvesInDist(htmlFile, rawHref) {
  if (EXTERNAL_OR_NON_PATH_RE.test(rawHref)) {
    return true
  }

  const pathPart = rawHref.split('#')[0].split('?')[0]
  if (!pathPart) {
    return true
  }

  let decoded
  try {
    decoded = decodeURIComponent(pathPart)
  } catch {
    decoded = pathPart
  }

  const target = decoded.startsWith('/')
    ? resolve(DIST_DIR, decoded.slice(1))
    : resolve(dirname(htmlFile), decoded)

  if (target !== DIST_DIR && !target.startsWith(`${DIST_DIR}/`)) {
    return false
  }

  if (decoded.endsWith('/')) {
    return isFile(join(target, 'index.html'))
  }

  return isFile(target) || isFile(join(target, 'index.html')) || isFile(`${target}.html`)
}

test('all internal hrefs in built dist/ resolve to existing files', () => {
  if (!existsSync(DIST_DIR)) {
    execFileSync('npm', ['run', 'build'], { stdio: 'pipe' })
  }

  const htmlFiles = collectHtmlFiles(DIST_DIR)
  assert.ok(htmlFiles.length > 0, 'expected built HTML files under dist/')

  const broken = []
  for (const htmlFile of htmlFiles) {
    const html = readFileSync(htmlFile, 'utf8')
    for (const match of html.matchAll(HREF_RE)) {
      const href = match[1].trim()
      if (!resolvesInDist(htmlFile, href)) {
        broken.push({
          page: relative(DIST_DIR, htmlFile),
          href,
        })
      }
    }
  }

  assert.deepStrictEqual(
    broken,
    [],
    `Found broken internal links in dist/:\n${broken.map((b) => `  ${b.page} -> ${b.href}`).join('\n')}`,
  )
})
