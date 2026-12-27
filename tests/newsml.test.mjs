import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { validateOutput } from 'newsmlg2'

const DATED_POST_RE = /^(\d{4}-\d{2}-\d{2}-.+)\.mdx$/

function collectFiles(dir, prefix = '') {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? join(prefix, entry.name) : entry.name
    if (entry.isDirectory()) {
      out.push(...collectFiles(join(dir, entry.name), rel))
    } else if (entry.isFile()) {
      out.push(rel)
    }
  }
  return out.sort()
}

function collectHtmlPages(distDir) {
  return collectFiles(distDir).filter((f) => f.endsWith('.html'))
}

function snapshotDir(dir) {
  const map = new Map()
  for (const rel of collectFiles(dir)) {
    map.set(rel, readFileSync(join(dir, rel)))
  }
  return map
}

test('NewsML-G2 spoke feed emission', () => {
  const stems = readdirSync('src/pages/blog')
    .map((name) => name.match(DATED_POST_RE)?.[1])
    .filter(Boolean)
    .sort()
  assert.ok(stems.length > 0, 'expected at least one dated blog post')

  // Baseline Astro build without NewsML emission to verify no extra routes are added.
  execFileSync('npx', ['astro', 'build'], { stdio: 'pipe' })
  const htmlBefore = collectHtmlPages('dist')

  // Full build (Astro + NewsML-G2 emission).
  execFileSync('npm', ['run', 'build'], { stdio: 'pipe' })
  const htmlAfter = collectHtmlPages('dist')
  assert.deepStrictEqual(
    htmlAfter,
    htmlBefore,
    'built HTML page set must not grow or change after NewsML emission',
  )

  // Validation passes cleanly.
  assert.deepStrictEqual(validateOutput('dist/news-data'), [])

  // One article package per dated post and one <newsItem> per post.
  const packages = readdirSync('dist/news-data/articles', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
  assert.deepStrictEqual(packages, stems)
  for (const stem of stems) {
    assert.ok(existsSync(join('dist/news-data/articles', stem, 'newsml.xml')))
    assert.ok(existsSync(join('dist/news-data/articles', stem, 'body.md')))
  }

  const xml = readFileSync('dist/news-data/newsml.xml', 'utf8')
  const newsItems = xml.match(/<newsItem\b/g) ?? []
  assert.strictEqual(newsItems.length, stems.length)

  // Every canonical equals https://www.limnifs.org/blog/<date>-<slug>/
  // and its built page dist/blog/<date>-<slug>/index.html exists.
  const canonicals = [
    ...xml.matchAll(/<link\s+rel="irel:canonical"\s+href="([^"]+)"\s*\/>/g),
  ].map((m) => m[1])
  assert.deepStrictEqual(
    canonicals.slice().sort(),
    stems.map((stem) => `https://www.limnifs.org/blog/${stem}/`),
  )
  for (const stem of stems) {
    assert.ok(
      existsSync(join('dist', 'blog', stem, 'index.html')),
      `missing built page dist/blog/${stem}/index.html`,
    )
  }

  // Re-emitting produces byte-identical output and introduces no extra routes.
  const firstSnapshot = snapshotDir('dist/news-data')
  execFileSync('node', ['scripts/emit-newsml.mjs'], { stdio: 'pipe' })
  const secondSnapshot = snapshotDir('dist/news-data')

  assert.deepStrictEqual([...secondSnapshot.keys()], [...firstSnapshot.keys()])
  for (const [rel, bytes] of firstSnapshot) {
    assert.ok(
      bytes.equals(secondSnapshot.get(rel)),
      `non-deterministic output in dist/news-data/${rel}`,
    )
  }
  assert.deepStrictEqual(collectHtmlPages('dist'), htmlBefore)
})
