import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const SUMMARY = JSON.parse(readFileSync('src/data/benchmark-summary.json', 'utf8'))
const MATRIX = JSON.parse(readFileSync('src/data/competitor-matrix.json', 'utf8'))

const PLAINTEXT = {
  php: 146847088,
  python: 99829285,
  enwik9: 1000000000,
  silesia: 211938580,
  gpt2: 548105171,
  linux: 1353499897,
  'whisper-tiny': 151061672,
  resnet50: 102157946,
}

const BANNED = /\bSOTA\b|state[\s-]+of[\s-]+the[\s-]+art/i

test('benchmark summary is the published CI JSON with provenance', () => {
  assert.equal(SUMMARY.schema, 'limnifs-benchmark-summary/v1')
  assert.equal(SUMMARY.generated_by, 'benchmarks/build_dashboard.py')
  assert.ok(SUMMARY.harness.competitor_matrix_script.includes('competitor_matrix.py'))
  assert.ok(SUMMARY.harness.run_it_yourself.includes('run_it_yourself.sh'))
  assert.ok(SUMMARY.runs.length >= 6)
  for (const run of SUMMARY.runs) {
    assert.match(run.date_utc, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
    assert.ok(run.sha256.length === 64)
  }
})

test('documented 0.4.9 rows are byte-consistent and dated', () => {
  const rows = SUMMARY.documented.latest_0_4_9
  assert.equal(rows.length, 8)
  for (const row of rows) {
    const plain = PLAINTEXT[row.corpus]
    assert.ok(plain, `missing plaintext size for ${row.corpus}`)
    const computed = (100 * row.bytes) / plain
    assert.ok(
      Math.abs(computed - row.ratio_percent) < 0.0001,
      `${row.corpus}: ${computed} vs ${row.ratio_percent}`,
    )
    assert.match(row.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(row.section.length > 0)
  }
})

test('losses are present in the published data', () => {
  const losses = SUMMARY.losses
  assert.ok(losses.documented.length > 0)
  assert.ok(losses.strong_matrix.length > 0)
  assert.ok(losses.ratio_raw_baseline.length > 0)
  assert.ok(losses.create_raw_baseline.length > 0)
  assert.ok(losses.extract_raw_baseline.length > 0)
  const latest = losses.strong_matrix.filter((x) => x.series === 'latest')
  assert.deepEqual(
    latest.map((x) => x.corpus).sort(),
    ['enwik9', 'linux', 'php', 'python'],
  )
  for (const x of latest) {
    assert.equal(x.best_tool, 'brotli-q11-lw')
    assert.ok(x.gap_pp > 0)
  }
})

test('competitor matrix has both matrices and raw-derived numbers', () => {
  assert.equal(MATRIX.schema, 'limnifs-competitor-matrix/v1')
  const strong = MATRIX.strong_matrix
  assert.equal(strong.date, '2026-12-28')
  assert.equal(strong.corpora.length, 6)
  const tools = Object.fromEntries(strong.tools.map((t) => [t.id, t]))
  assert.equal(tools['brotli-q11-lw'].version, '1.2.1')
  assert.ok(tools['brotli-q11-lw'].flags.includes('--large_window=30'))
  assert.equal(tools['7z-mx9'].version, '17.05')
  assert.equal(tools['zpaq-m5'].installed, false)

  const enwik9 = strong.corpora.find((c) => c.corpus === 'enwik9')
  assert.equal(enwik9.competitors['brotli-q11-lw'].bytes, 199102769)
  assert.ok(Math.abs(enwik9.competitors['brotli-q11-lw'].ratio_percent - 19.9103) < 0.0001)
  assert.equal(enwik9.verdicts.latest.result, 'loss')
  assert.equal(enwik9.verdicts.latest.best_tool, 'brotli-q11-lw')

  const silesia = strong.corpora.find((c) => c.corpus === 'silesia')
  assert.equal(silesia.verdicts.matrix_date.result, 'loss')
  assert.equal(silesia.verdicts.latest.result, 'win')

  assert.equal(MATRIX.shipped_defaults.documented_snapshot.rows.length, 14)
  assert.ok(MATRIX.shipped_defaults.formats.every((f) => f.flags))
  assert.ok(MATRIX.documented_losses.length > 0)
})

test('pages render the JSON and name the losses; no unmeasured superlatives', () => {
  const benchmarks = readFileSync('src/pages/benchmarks.astro', 'utf8')
  const compare = readFileSync('src/pages/compare/index.astro', 'utf8')
  const compareData = readFileSync('src/data/compare.ts', 'utf8')
  for (const [name, text] of [
    ['benchmarks.astro', benchmarks],
    ['compare/index.astro', compare],
    ['data/compare.ts', compareData],
  ]) {
    assert.equal(BANNED.test(text), false, `banned wording in ${name}`)
  }
  // The dashboard renders the JSON (imports both published files) rather than hand-typed rows.
  assert.ok(benchmarks.includes("import rawSummary from '../data/benchmark-summary.json'"))
  assert.ok(benchmarks.includes('summary.losses'))
  assert.ok(compare.includes("import rawMatrix from '../../data/competitor-matrix.json'"))
  assert.ok(compare.includes('strong.losses'))
  assert.ok(compare.includes('/use-cases/'))
  // Deliberately not claimed in v0.4.14.
  assert.ok(compareData.includes('registry push/pull'))
  assert.ok(compareData.includes('composefs CLI export'))
})

test('navigation and entry points link /compare/ and /benchmarks/', () => {
  const site = readFileSync('src/config/site.ts', 'utf8')
  assert.ok(site.includes("'/compare/'"))
  assert.ok(site.includes("'/benchmarks/'"))
  const home = readFileSync('src/pages/index.astro', 'utf8')
  assert.ok(home.includes('href="/compare/"'))
  assert.ok(home.includes('href="/benchmarks/"'))
  const product = readFileSync('src/pages/product/index.astro', 'utf8')
  assert.ok(product.includes('href="/compare/"'))
  assert.ok(product.includes('href="/benchmarks/"'))
  const performance = readFileSync('src/pages/performance.astro', 'utf8')
  assert.ok(performance.includes('href="/benchmarks/"'))
  assert.ok(performance.includes('href="/compare/"'))
})

test('sync script parses and the data files match the published shapes', () => {
  assert.ok(existsSync('scripts/sync-benchmark-data.mjs'))
  execFileSync(process.execPath, ['--check', 'scripts/sync-benchmark-data.mjs'], { stdio: 'pipe' })
  assert.equal(SUMMARY.schema, 'limnifs-benchmark-summary/v1')
  assert.equal(MATRIX.schema, 'limnifs-competitor-matrix/v1')
})
