import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

// Every live blog post must carry schema.org JSON-LD: a BlogPosting (or
// Article/NewsArticle) with a timezone-qualified datePublished, author,
// publisher, image and mainEntityOfPage, plus a BreadcrumbList whose last
// crumb is the article URL (news audit 2027-01-01, Phase 3 metadata).
const DATED_POST_RE = /^(\d{4}-\d{2}-\d{2}-.+)\.mdx$/

function ensureBuild() {
  if (!existsSync(join('dist', 'index.html'))) {
    execFileSync('npm', ['run', 'build'], { stdio: 'pipe' })
  }
}

function jsonLdBlocks(html) {
  return [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => JSON.parse(match[1]))
}

test('blog posts carry BlogPosting and BreadcrumbList JSON-LD', () => {
  ensureBuild()
  assert.ok(existsSync('public/og-image.png'), 'social image must exist')

  const slugs = readdirSync('src/pages/blog')
    .filter((name) => DATED_POST_RE.test(name))
    .map((name) => name.replace(/\.mdx$/, ''))
    .sort()
  assert.ok(slugs.length > 0, 'expected dated blog posts')

  for (const slug of slugs) {
    const html = readFileSync(join('dist', 'blog', slug, 'index.html'), 'utf8')
    const blocks = jsonLdBlocks(html)
    const article = blocks.find((block) =>
      ['BlogPosting', 'NewsArticle', 'Article'].includes(block['@type']),
    )
    const crumbs = blocks.find((block) => block['@type'] === 'BreadcrumbList')

    assert.ok(article, `${slug}: article JSON-LD is present`)
    assert.equal(
      article['@context'],
      'https://schema.org',
      `${slug}: article @context`,
    )
    assert.match(
      article.datePublished,
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/,
      `${slug}: datePublished carries time and timezone`,
    )
    assert.ok(article.author?.name, `${slug}: author name`)
    assert.ok(article.publisher?.name, `${slug}: publisher name`)
    assert.ok(article.image?.url, `${slug}: image url`)
    assert.match(
      article.mainEntityOfPage?.['@id'] ?? '',
      /^https:\/\/www\.limnifs\.org\/blog\/.+\/$/,
      `${slug}: mainEntityOfPage`,
    )

    assert.ok(crumbs, `${slug}: BreadcrumbList JSON-LD is present`)
    assert.ok(
      Array.isArray(crumbs.itemListElement) && crumbs.itemListElement.length >= 3,
      `${slug}: breadcrumb trail has Home, Blog and the post`,
    )
    assert.equal(
      crumbs.itemListElement.at(-1).item,
      article.mainEntityOfPage['@id'],
      `${slug}: last crumb is the article URL`,
    )
  }
})
