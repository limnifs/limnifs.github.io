import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import config from '../astro.config.mjs'

// The release-train digest convention: a folded post is moved out of
// src/pages/blog into src/blog-archive/ (git mv, never deleted), its former
// URL redirects to its entry in the digest's per-version list, and nothing
// downstream (blog index, sitemap, RSS, NewsML) lists it any more.
const ARCHIVE_DIR = 'src/blog-archive'
const DATED_POST_RE = /^(\d{4}-\d{2}-\d{2}-.+)\.mdx$/

// The trains folded so far, with the release span each digest covers
// (inclusive), so a note cannot be redirected into another train's digest.
// The early-line digest spans v0.1.0–v0.3.9, below every later train, so it
// is listed last: a note resolves to the first train that covers it.
const FOLDED_TRAINS = [
  {
    digest: '2026-12-28-limnifs-engine-0-3-77-0-3-86-release-train',
    from: [0, 3, 77],
    to: [0, 3, 86],
  },
  {
    digest: '2026-12-28-limnifs-engine-0-3-88-0-4-4-release-train',
    from: [0, 3, 88],
    to: [0, 4, 4],
  },
  {
    digest: '2026-12-28-limnifs-0-1-0-0-3-9-the-early-line',
    from: [0, 1, 0],
    to: [0, 3, 9],
  },
]

function compareVersions(a, b) {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

function ensureBuild() {
  if (!existsSync(join('dist', 'index.html'))) {
    execFileSync('npm', ['run', 'build'], { stdio: 'pipe' })
  }
}

test('folded release-train posts', async (t) => {
  const redirects = config.redirects ?? {}
  const archived = existsSync(ARCHIVE_DIR)
    ? readdirSync(ARCHIVE_DIR).filter((name) => DATED_POST_RE.test(name))
    : []

  await t.test('the archive holds only dated posts', () => {
    assert.ok(archived.length > 0, `expected archived posts under ${ARCHIVE_DIR}`)
  })

  await t.test('every archived post has a redirect for its former URL', () => {
    const missing = archived.filter((name) => {
      const slug = name.replace(/\.mdx$/, '')
      return !(`/blog/${slug}` in redirects)
    })
    assert.deepStrictEqual(
      missing,
      [],
      `archived posts without a redirect: ${missing.join(', ')}`,
    )
  })

  await t.test('no archived post is still a routable blog page', () => {
    const live = readdirSync('src/pages/blog').filter((name) => DATED_POST_RE.test(name))
    const both = archived.filter((name) => live.includes(name))
    assert.deepStrictEqual(both, [], `posts both live and archived: ${both.join(', ')}`)
  })

  await t.test('every archived note redirects into the digest for its own train', () => {
    for (const name of archived) {
      const slug = name.replace(/\.mdx$/, '')
      const version = slug.match(/v(\d+)\.(\d+)\.(\d+)/)
      assert.ok(version, `archived post without a release version: ${name}`)
      const tuple = version.slice(1).map(Number)
      const anchor = `v${tuple.join('-')}`
      const train = FOLDED_TRAINS.find(
        ({ from, to }) =>
          compareVersions(from, tuple) <= 0 && compareVersions(tuple, to) <= 0,
      )
      assert.ok(train, `no folded train covers release ${tuple.join('.')}`)
      assert.strictEqual(
        redirects[`/blog/${slug}`],
        `/blog/${train.digest}/#${anchor}`,
        `${slug} does not redirect to its own entry in ${train.digest}`,
      )
      assert.ok(
        existsSync(join('src', 'pages', 'blog', `${train.digest}.mdx`)),
        `digest post is not a live blog page: ${train.digest}`,
      )
    }
  })

  await t.test('every redirect target is a built digest page with that anchor', () => {
    ensureBuild()
    const pages = new Map()
    for (const [from, target] of Object.entries(redirects)) {
      assert.match(from, /^\/blog\/[\w.-]+$/, `redirect source is not a blog URL: ${from}`)
      const [path, anchor] = target.split('#')
      assert.ok(anchor, `redirect without an anchor: ${from} -> ${target}`)
      const page = join('dist', path, 'index.html')
      if (!pages.has(page)) {
        pages.set(page, existsSync(page) ? readFileSync(page, 'utf8') : null)
      }
      const html = pages.get(page)
      assert.ok(html, `redirect target page is not built: ${page}`)
      assert.ok(
        html.includes(`id="${anchor}"`),
        `anchor #${anchor} missing from ${page}`,
      )
      // The stub Astro emits at the old path must keep the fragment.
      const stub = join('dist', from, 'index.html')
      assert.ok(existsSync(stub), `missing redirect stub ${stub}`)
      const stubHtml = readFileSync(stub, 'utf8')
      assert.ok(
        stubHtml.includes(target),
        `redirect stub ${stub} does not point at ${target}`,
      )
    }
  })

  await t.test('archived posts are out of the feed, the index and the sitemap', () => {
    ensureBuild()
    const newsml = readFileSync(join('dist', 'news-data', 'newsml.xml'), 'utf8')
    const rss = readFileSync(join('dist', 'rss.xml'), 'utf8')
    const sitemap = readFileSync(join('dist', 'sitemap-0.xml'), 'utf8')
    const index = readFileSync(join('dist', 'blog', 'index.html'), 'utf8')
    for (const name of archived) {
      const slug = name.replace(/\.mdx$/, '')
      for (const [label, source] of [
        ['newsml.xml', newsml],
        ['rss.xml', rss],
        ['sitemap-0.xml', sitemap],
        ['blog/index.html', index],
      ]) {
        assert.ok(
          !source.includes(`/blog/${slug}/`),
          `${label} still lists the archived post /blog/${slug}/`,
        )
      }
      assert.ok(
        !existsSync(join('dist', 'news-data', 'articles', slug)),
        `news-data still packages the archived post ${slug}`,
      )
    }
  })
})
