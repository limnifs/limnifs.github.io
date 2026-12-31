import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const SNAPSHOT = JSON.parse(readFileSync('src/data/cli-help.snapshot.json', 'utf8'))
const REFERENCE = JSON.parse(readFileSync('src/data/cli-reference.json', 'utf8'))

test('CLI snapshot is the limni v0.4.16 --help record', () => {
  assert.equal(SNAPSHOT.schema, 'limni-cli-help/v1')
  assert.equal(SNAPSHOT.release, 'v0.4.16')
  assert.equal(SNAPSHOT.version, 'limni 0.4.16')
  assert.ok(SNAPSHOT.root.startsWith('LimniFS CLI.'))
  for (const feature of [
    'tar',
    'sparse-index',
    'xattr',
    'fuse',
    'key-wrap-pq',
    'signing-mldsa',
    'http',
    'http-tls',
    's3-auth',
  ]) {
    assert.ok(SNAPSHOT.features.includes(feature), `snapshot features missing ${feature}`)
  }
  for (const name of ['limn', 'verify', 'layer', 'mount', 'por', 'export-oci', 'toc', 'wrap', 'erase']) {
    assert.ok(SNAPSHOT.commands[name], `snapshot missing subcommand ${name}`)
  }
  assert.deepEqual(Object.keys(SNAPSHOT.commands.por.subcommands).sort(), [
    'challenge',
    'respond',
    'verify',
  ])
})

test('CLI reference is generated from the snapshot and covers every subcommand once', () => {
  assert.equal(REFERENCE.schema, 'limni-cli-reference/v1')
  assert.equal(REFERENCE.release, SNAPSHOT.release)
  assert.equal(REFERENCE.version, SNAPSHOT.version)

  const snapshotNames = Object.keys(SNAPSHOT.commands).sort()
  assert.deepEqual(Object.keys(REFERENCE.commands).sort(), snapshotNames)

  const grouped = REFERENCE.groups.flatMap((g) => g.commands)
  assert.deepEqual([...grouped].sort(), snapshotNames, 'groups must cover every subcommand once')
  assert.equal(new Set(grouped).size, grouped.length, 'a subcommand appears in two groups')

  for (const name of snapshotNames) {
    const cmd = REFERENCE.commands[name]
    assert.ok(cmd.summary.length > 0, `${name} has no summary`)
    assert.ok(cmd.usage.startsWith(`limni ${name}`) || cmd.usage === `limni ${name} <COMMAND>`,
      `${name} usage unexpected: ${cmd.usage}`)
    assert.ok(Array.isArray(cmd.options), `${name} options missing`)
    for (const option of cmd.options) {
      assert.ok(option.flags.startsWith('-'), `${name} option without flags`)
      // Some options genuinely have no help text in limni v0.4.16 (e.g.
      // `limni add --profile`); the page renders an em dash for those.
      assert.equal(typeof option.description, 'string', `${name} ${option.flags} description`)
    }
  }
})

test('feature gates are attached to the optional flags and subcommands', () => {
  const gateOf = (cmd, flag) => {
    const option = REFERENCE.commands[cmd].options.find((o) => o.flag === flag)
    assert.ok(option, `${cmd} missing ${flag}`)
    return option.gate ?? null
  }
  const verifyGates = Object.fromEntries(
    ['--remote', '--max-fetch-bytes', '--max-total-bytes', '--s3-endpoint', '--ipfs-gateway',
      '--cache-dir', '--cache-max-bytes', '--s3-auth', '--s3-region', '--ca-cert']
      .map((flag) => [flag, gateOf('verify', flag)]),
  )
  assert.equal(verifyGates['--remote'], 'http')
  assert.equal(verifyGates['--cache-dir'], 'http')
  assert.equal(verifyGates['--s3-auth'], 's3-auth')
  assert.equal(verifyGates['--s3-region'], 's3-auth')
  assert.equal(verifyGates['--ca-cert'], 'http-tls')

  // Every remote-capable read command carries the http gate on --remote.
  for (const cmd of ['ls', 'cat', 'cat-multi', 'stat', 'tree', 'extract', 'diff', 'verify']) {
    assert.equal(gateOf(cmd, '--remote'), 'http', `${cmd} --remote gate`)
  }

  assert.equal(gateOf('limn', '--from-tar'), 'tar')
  assert.equal(gateOf('wrap', '--pq'), 'key-wrap-pq')
  assert.equal(gateOf('rotate', '--pq'), 'key-wrap-pq')
  assert.equal(gateOf('sign-keygen', '--scheme'), 'signing-mldsa')

  const commandGates = (cmd) => (REFERENCE.commands[cmd].gates ?? []).map((g) => g.feature)
  assert.deepEqual(commandGates('mount'), ['fuse'])
  assert.deepEqual(commandGates('tar'), ['tar'])
  assert.deepEqual(commandGates('export-oci'), ['tar'])
  assert.ok(REFERENCE.commands.mount.note, 'mount note missing (stale v0.4.16 composefs help text)')

  for (const feature of ['http', 'http-tls', 's3-auth', 'fuse', 'tar', 'key-wrap-pq', 'signing-mldsa', 'sparse-index', 'xattr']) {
    assert.ok(REFERENCE.feature_gates[feature], `feature gate legend missing ${feature}`)
  }
})

test('committed CLI reference matches the committed snapshot (offline drift check)', () => {
  const out = execFileSync(
    process.execPath,
    ['scripts/generate-cli-reference.mjs', '--check'],
    { encoding: 'utf8' },
  )
  assert.match(out, /CLI reference is up to date/)
})

test('CLI reference is linked from get-started, docs and the use-case command sections', () => {
  for (const file of [
    'src/pages/get-started/index.astro',
    'src/pages/docs/index.astro',
    'src/pages/use-cases/[slug].astro',
  ]) {
    const text = readFileSync(file, 'utf8')
    assert.ok(text.includes('/docs/cli/'), `${file} does not link /docs/cli/`)
  }
  const page = readFileSync('src/pages/docs/cli.astro', 'utf8')
  assert.ok(page.includes("import rawReference from '../../data/cli-reference.json'"))
  assert.ok(page.includes('generate-cli-reference.mjs'))
})
