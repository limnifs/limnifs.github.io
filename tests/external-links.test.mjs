import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import {
  checkGithubFragment,
  extractHrefs,
  githubHeadingSlug,
  headingSlugs,
  isTextPath,
  parseLimnifsGithubUrl,
} from '../scripts/lib/external-links.mjs'

test('extractHrefs finds href attributes and deduplicates', () => {
  const html = '<a href="https://github.com/limnifs/limnifs">x</a><a href=\'/docs/\'>y</a><a href="https://github.com/limnifs/limnifs">z</a>'
  assert.deepEqual(extractHrefs(html), ['https://github.com/limnifs/limnifs', '/docs/'])
})

test('parseLimnifsGithubUrl classifies limnifs links and rejects others', () => {
  assert.equal(parseLimnifsGithubUrl('https://example.com/x'), null)
  assert.equal(parseLimnifsGithubUrl('https://github.com/other/repo'), null)

  assert.deepEqual(parseLimnifsGithubUrl('https://github.com/limnifs'), {
    repo: null,
    kind: 'org',
    path: '',
    fragment: '',
  })

  const repo = parseLimnifsGithubUrl('https://github.com/limnifs/limnifs')
  assert.equal(repo.kind, 'repo')
  assert.equal(repo.repo, 'limnifs')

  const blob = parseLimnifsGithubUrl(
    'https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md#pmmd7',
  )
  assert.equal(blob.kind, 'file')
  assert.equal(blob.repo, 'limnifs')
  assert.equal(blob.ref, 'main')
  assert.equal(blob.path, 'docs/benchmark-scorecard.md')
  assert.equal(blob.fragment, 'pmmd7')
  assert.equal(
    blob.rawUrl,
    'https://raw.githubusercontent.com/limnifs/limnifs/main/docs/benchmark-scorecard.md',
  )

  const dir = parseLimnifsGithubUrl('https://github.com/limnifs/limnifs/tree/main/limnifs-reader')
  assert.equal(dir.kind, 'dir')
  assert.equal(dir.path, 'limnifs-reader')

  const issue = parseLimnifsGithubUrl('https://github.com/limnifs/limnifs/issues/491')
  assert.equal(issue.kind, 'issue')
  assert.equal(issue.number, 491)

  const pr = parseLimnifsGithubUrl('https://github.com/limnifs/limnifs/pull/436')
  assert.equal(pr.kind, 'issue')
  assert.equal(pr.number, 436)

  assert.equal(parseLimnifsGithubUrl('https://github.com/limnifs/limnifs/releases').kind, 'releases')
  assert.equal(
    parseLimnifsGithubUrl('https://github.com/limnifs/limnifs/compare/limni-v0.4.4...limni-v0.4.15').kind,
    'compare',
  )
})

test('GitHub heading slugs and anchors', () => {
  assert.equal(githubHeadingSlug('The releases, v0.3.88 to v0.4.9'), 'the-releases-v0388-to-v049')
  assert.equal(githubHeadingSlug('`limni verify --deep`'), 'limni-verify---deep')
  const { slugs } = headingSlugs('# Title\n\n## Alpha\n\n## Alpha\n\n```\n# not a heading\n```\n')
  assert.ok(slugs.has('title'))
  assert.ok(slugs.has('alpha'))
  assert.ok(slugs.has('alpha-1'))
  assert.ok(!slugs.has('not-a-heading'))

  const md = '# One\n\n## Two words\n\n<a name="custom"></a>\n'
  assert.equal(checkGithubFragment('two-words', md, true), 'ok')
  assert.equal(checkGithubFragment('custom', md, true), 'ok')
  assert.equal(checkGithubFragment('missing', md, true), 'broken')
  assert.equal(checkGithubFragment('L2', 'a\nb\nc', true), 'ok')
  assert.equal(checkGithubFragment('L5', 'a\nb\nc', true), 'broken')
  assert.equal(checkGithubFragment('L1-L3', 'a\nb\nc', true), 'ok')
  assert.equal(checkGithubFragment('L1-L9', 'a\nb\nc', true), 'broken')
  assert.equal(checkGithubFragment('anchor', 'binary', false), 'unverifiable')
  assert.equal(checkGithubFragment('', 'anything', false), 'ok')
  assert.ok(isTextPath('docs/benchmark-scorecard.md'))
  assert.ok(!isTextPath('public/logo.png'))
})

test('link check script, workflow and docs are wired', () => {
  assert.ok(existsSync('scripts/check-external-links.mjs'))
  const workflow = readFileSync('.github/workflows/link-check.yml', 'utf8')
  assert.match(workflow, /schedule:/)
  assert.match(workflow, /continue-on-error: true/)
  assert.match(workflow, /check-external-links\.mjs/)
  assert.match(workflow, /GITHUB_STEP_SUMMARY/)
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  assert.ok(pkg.scripts['check:links'])
  const readme = readFileSync('README.md', 'utf8')
  assert.match(readme, /check-external-links/)
})
