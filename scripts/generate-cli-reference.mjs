#!/usr/bin/env node
// Generate the /docs/cli/ reference from the real `limni --help` output.
//
//   node scripts/generate-cli-reference.mjs --binary /path/to/limni
//       Run `limni --help` and every subcommand's `--help`, write the raw
//       snapshot to src/data/cli-help.snapshot.json and the parsed reference to
//       src/data/cli-reference.json.
//
//   node scripts/generate-cli-reference.mjs
//       Rebuild src/data/cli-reference.json from the committed snapshot (no
//       binary needed; deterministic).
//
//   node scripts/generate-cli-reference.mjs --binary /path/to/limni --check
//       Capture from the binary and exit 1 if the snapshot or reference differs
//       from the committed files (drift check).
//
//   node scripts/generate-cli-reference.mjs --check
//       Exit 1 if the committed reference does not match the committed
//       snapshot (offline sanity check).
//
// The binary is looked up from --binary, $LIMNI_BIN, or ./limni.
// Capture a v0.4.16 binary with every feature enabled so every subcommand and
// flag is present:
//
//   cargo build -p limni --features tar,sparse-index,xattr,fuse,key-wrap-pq,signing-mldsa,http,http-tls,s3-auth

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SNAPSHOT_PATH = 'src/data/cli-help.snapshot.json'
const REFERENCE_PATH = 'src/data/cli-reference.json'
const PINNED_RELEASE = 'v0.4.16'

const FEATURES = [
  'tar',
  'sparse-index',
  'xattr',
  'fuse',
  'key-wrap-pq',
  'signing-mldsa',
  'http',
  'http-tls',
  's3-auth',
]

const FEATURE_GATES = {
  http: {
    feature: 'http',
    summary: 'Remote (network-first) reads for manifest-only images.',
    detail:
      'Enables the --remote flag set on ls, cat, cat-multi, stat, tree, extract, diff and verify --deep. Without it, --remote fails at startup naming the feature; default builds link no network code.',
  },
  'http-tls': {
    feature: 'http-tls',
    summary: 'https:// slab locators.',
    detail:
      'rustls + webpki-roots, private CAs via --ca-cert or HttpLocator::with_root_store. Pulls aws-lc-rs, which builds C/assembly. Implies http.',
  },
  's3-auth': {
    feature: 's3-auth',
    summary: 'AWS SigV4 request signing for s3:// locators.',
    detail:
      'Enables --s3-auth and --s3-region; credentials come from the AWS environment (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, optional AWS_SESSION_TOKEN, AWS_REGION / AWS_DEFAULT_REGION). Implies http. No secret flags exist.',
  },
  fuse: {
    feature: 'fuse',
    summary: 'Read-only FUSE mount.',
    detail:
      'Unix only (Linux, macOS). The mount subcommand is compiled only into a build with the fuse feature; Windows binaries do not mount.',
  },
  tar: {
    feature: 'tar',
    summary: 'Tar streaming and OCI export.',
    detail:
      'Enables limn --from-tar, limni tar, limni convert tar.gz/tgz input, and limni export-oci (a local OCI image layout directory — it does not push to a registry).',
  },
  'key-wrap-pq': {
    feature: 'key-wrap-pq',
    summary: 'Post-quantum hybrid vault key envelopes.',
    detail:
      'Wrap/rotate --pq writes envelope version 2 (X25519 + ML-KEM-768, FIPS 203) envelopes; without the feature --pq fails cleanly.',
  },
  'signing-mldsa': {
    feature: 'signing-mldsa',
    summary: 'ML-DSA-65 / ML-DSA-87 manifest signatures.',
    detail:
      'FIPS 204, scheme ids 2/3. sign-keygen --scheme mldsa|mldsa87 needs this feature; Ed25519 signing is built in.',
  },
  'sparse-index': {
    feature: 'sparse-index',
    summary: 'Layer-build Bloom fast path (CLI accelerator).',
    detail: 'Included in the official release binaries; no separate CLI flag.',
  },
  xattr: {
    feature: 'xattr',
    summary: 'Capture and restore extended attributes.',
    detail: 'Unix filesystems; included in the official release binaries.',
  },
}

// Option-level feature gates, keyed by the long flag. Every read command that
// flattens RemoteReadArgs gets the remote gates automatically.
const OPTION_GATES = {
  '--remote': { feature: 'http' },
  '--max-fetch-bytes': { feature: 'http' },
  '--max-total-bytes': { feature: 'http' },
  '--s3-endpoint': { feature: 'http' },
  '--ipfs-gateway': { feature: 'http' },
  '--cache-dir': { feature: 'http' },
  '--cache-max-bytes': { feature: 'http' },
  '--s3-auth': { feature: 's3-auth' },
  '--s3-region': { feature: 's3-auth' },
  '--ca-cert': { feature: 'http-tls' },
  '--from-tar': { feature: 'tar' },
  '--pq': { feature: 'key-wrap-pq' },
  '--scheme': {
    feature: 'signing-mldsa',
    note: 'the mldsa and mldsa87 values need signing-mldsa; ed25519 is built in',
  },
}

// Command-level gates and notes.
const COMMAND_GATES = {
  mount: [
    {
      feature: 'fuse',
      note: 'The mount subcommand exists only in a build with the fuse feature (Unix).',
    },
  ],
  tar: [{ feature: 'tar', note: 'Requires a build with the tar feature.' }],
  'export-oci': [{ feature: 'tar', note: 'Requires a build with the tar feature.' }],
  convert: [
    {
      feature: 'tar',
      note: 'tar.gz/tgz input needs the tar feature; SquashFS/DwarFS detection works without it.',
    },
  ],
  limn: [
    {
      feature: 'tar',
      note: '--from-tar needs the tar feature; --sign-key with an ML-DSA key needs signing-mldsa.',
    },
  ],
  'sign-keygen': [
    { feature: 'signing-mldsa', note: 'The mldsa and mldsa87 schemes need signing-mldsa.' },
  ],
  'verify-sig': [
    {
      feature: 'signing-mldsa',
      note: 'Verifying an ML-DSA signature needs signing-mldsa; Ed25519 is built in. --bundle is offline Sigstore keyless verification only (no keyless signing).',
    },
  ],
  extract: [
    {
      feature: 'signing-mldsa',
      note: '--verify-key with an ML-DSA key needs signing-mldsa; --base resolves layer chains.',
    },
  ],
}

const COMMAND_NOTES = {
  mount:
    'In limni v0.4.16 the captured `mount --help` text begins with a stale composefs-export paragraph left over from a removed command; `mount` mounts a `.lim` image as a read-only filesystem through FUSE (Linux/macOS, built with `--features fuse`).',
}

// Subcommand groups (MECE: every subcommand appears in exactly one group).
const GROUPS = [
  {
    id: 'pack',
    title: 'Pack and convert',
    blurb: 'Build a `.lim` image from a directory tree or a tar archive.',
    commands: ['limn', 'convert'],
  },
  {
    id: 'read',
    title: 'Read and inspect',
    blurb: 'List, read, stat, tree, extract, inspect and diff images, and inspect slabs or the manifest history.',
    commands: ['ls', 'cat', 'cat-multi', 'stat', 'tree', 'inspect', 'extract', 'slab', 'history', 'dedup', 'diff', 'benchmark'],
  },
  {
    id: 'write',
    title: 'Layers, derivations and maintenance',
    blurb: 'Layers over a base, in-place deepening, compaction, single-image edits and garbage analysis.',
    commands: ['layer', 'deepen', 'turnover', 'compact', 'add', 'delete', 'gc'],
  },
  {
    id: 'verify',
    title: 'Verify, check and repair',
    blurb: 'Recompute the Merkle root, deep-hash every drop, and rebuild corrupted slabs from parity sidecars.',
    commands: ['verify', 'check', 'repair'],
  },
  {
    id: 'signing',
    title: 'Signing, anchoring and proofs',
    blurb: 'Manifest keys and signatures, offline timestamp anchors, selective-disclosure proofs and proof-of-replication spot checks.',
    commands: ['keygen', 'sign-keygen', 'verify-sig', 'anchor', 'anchor-verify', 'prove', 'prove-verify', 'prove-range', 'verify-range', 'por'],
  },
  {
    id: 'crypto',
    title: 'Encryption and erasure',
    blurb: 'File sealing, vault key envelopes (including post-quantum hybrid), per-drop erasure, and Shamir secret sharing.',
    commands: ['seal', 'open', 'wrap', 'rotate', 'erase', 'verify-erasure', 'shamir-split', 'shamir-combine'],
  },
  {
    id: 'export',
    title: 'Export, distribution and mount',
    blurb: 'OCI image layout and EROFS export, manifest-only remote images, lazy-pull TOCs, tar streaming and read-only FUSE mount.',
    commands: ['export-oci', 'export-erofs', 'export-manifest', 'toc', 'tar', 'mount'],
  },
  {
    id: 'shell',
    title: 'Shell integration',
    blurb: 'Shell completion and built-in help.',
    commands: ['completions'],
  },
]

function run(binary, args) {
  return execFileSync(binary, args, {
    encoding: 'utf8',
    env: { ...process.env, COLUMNS: '100', NO_COLOR: '1', CLICOLOR: '0' },
    maxBuffer: 16 * 1024 * 1024,
  })
}

function normalize(text) {
  return `${text.replace(/\r\n/g, '\n').replace(/\s+$/, '')}\n`
}

function sectionBody(text, name) {
  const lines = text.split('\n')
  const i = lines.indexOf(`${name}:`)
  if (i === -1) return []
  const body = []
  for (const line of lines.slice(i + 1)) {
    if (/^(Arguments|Options|Commands):$/.test(line)) break
    body.push(line)
  }
  return body
}

function commandNamesFromHelp(text) {
  const names = []
  for (const { head } of parseSection(sectionBody(text, 'Commands'))) {
    names.push(head.split(/\s+/)[0])
  }
  return names.filter((n) => n !== 'help')
}

function capture(binary) {
  const version = normalize(run(binary, ['--version'])).trim()
  const root = normalize(run(binary, ['--help']))
  const names = commandNamesFromHelp(root)
  const commands = {}
  for (const name of names) {
    const help = normalize(run(binary, [name, '--help']))
    const subNames = commandNamesFromHelp(help)
    const entry = { help }
    if (subNames.length) {
      entry.subcommands = {}
      for (const sub of subNames) {
        entry.subcommands[sub] = normalize(run(binary, [name, sub, '--help']))
      }
    }
    commands[name] = entry
  }
  return {
    schema: 'limni-cli-help/v1',
    generator: 'scripts/generate-cli-reference.mjs',
    release: PINNED_RELEASE,
    binary: 'limni',
    version,
    features: FEATURES,
    root,
    commands,
  }
}

// Split a clap section into entries. Entry heads are indented 2–6 spaces; the
// head line may carry an inline description after two or more spaces, and
// long descriptions continue on lines indented 10+ spaces.
function parseSection(body) {
  const entries = []
  let cur = null
  const finish = () => {
    if (!cur) return
    const head = cur.head.trim()
    let flags = head
    let inline = ''
    const m = /^(.*?\S)\s{2,}(.*)$/.exec(head)
    if (m) {
      flags = m[1]
      inline = m[2].trim()
    }
    const continuation = cur.lines
      .map((l) => l.replace(/^ {1,10}/, '').trimEnd())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    const description = [inline, continuation].filter(Boolean).join('\n\n')
    entries.push({ head: flags, description })
    cur = null
  }
  for (const line of body) {
    if (/^ {2,6}\S/.test(line)) {
      finish()
      cur = { head: line, lines: [] }
    } else if (cur) {
      cur.lines.push(line)
    }
  }
  finish()
  return entries
}

function parseCommandList(body) {
  return parseSection(body).map(({ head, description }) => ({
    name: head.split(/\s+/)[0],
    about: description.replace(/\n+/g, ' ').trim(),
  }))
}

function parseFlagHead(head) {
  const long = /--[a-z0-9-]+/.exec(head)
  const short = /(?:^|,\s*)(-[a-zA-Z])(?=[,\s]|$)/.exec(head)
  const arg = /<[^>]+>|\[[^\]]+\]/.exec(head)
  return {
    flags: head,
    flag: long ? long[0] : short ? short[1] : head,
    arg: arg ? arg[0] : null,
  }
}

function gateForOption(option, commandName) {
  const gate = OPTION_GATES[option.flag]
  if (!gate) return {}
  return {
    gate: gate.feature,
    gate_note: gate.note ?? null,
  }
}

function parseHelpText(text, name) {
  const lines = text.split('\n')
  const usageIdx = lines.findIndex((l) => l.startsWith('Usage:'))
  const descText = lines.slice(0, usageIdx === -1 ? 0 : usageIdx).join('\n').trim()
  const paragraphs = descText
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const usage = usageIdx === -1 ? '' : lines[usageIdx].replace(/^Usage:\s*/, '').trim()

  const sections = {}
  let current = null
  for (const line of lines.slice(usageIdx + 1)) {
    if (/^(Arguments|Options|Commands):$/.test(line)) {
      current = line.slice(0, -1).toLowerCase()
      sections[current] = []
    } else if (current) {
      sections[current].push(line)
    }
  }

  const parsed = {
    name,
    summary: paragraphs[0] ?? '',
    description: paragraphs.slice(1),
    usage,
    arguments: [],
    options: [],
    subcommands: [],
  }

  for (const { head, description } of parseSection(sections.arguments ?? [])) {
    const arg = /<[^>]+>|\[[^\]]+\]/.exec(head)
    parsed.arguments.push({
      name: arg ? arg[0] : head,
      rest: arg ? head.slice(head.indexOf(arg[0]) + arg[0].length).trim() || null : null,
      description,
    })
  }
  for (const { head, description } of parseSection(sections.options ?? [])) {
    if (head === '-h, --help' || head === '--help') continue
    const option = {
      ...parseFlagHead(head),
      description,
      ...gateForOption(parseFlagHead(head), name),
    }
    parsed.options.push(option)
  }
  for (const cmd of parseCommandList(sections.commands ?? [])) {
    if (cmd.name === 'help') continue
    parsed.subcommands.push(cmd)
  }
  return parsed
}

function buildReference(snapshot) {
  const root = snapshot.root
  const rootLines = root.split('\n')
  const usageIdx = rootLines.findIndex((l) => l.startsWith('Usage:'))
  const about = rootLines
    .slice(0, usageIdx)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()

  const commands = {}
  for (const name of commandNamesFromHelp(root)) {
    const entry = snapshot.commands[name]
    const parsed = parseHelpText(entry.help, name)
    if (entry.subcommands) {
      parsed.subcommands = parsed.subcommands.map((sub) => {
        const subText = entry.subcommands[sub.name]
        if (!subText) return { ...sub, description: '', usage: '', arguments: [], options: [] }
        const subParsed = parseHelpText(subText, `${name} ${sub.name}`)
        return {
          name: sub.name,
          summary: subParsed.summary,
          description: subParsed.description,
          usage: subParsed.usage,
          arguments: subParsed.arguments,
          options: subParsed.options,
        }
      })
    }
    if (COMMAND_GATES[name]) parsed.gates = COMMAND_GATES[name]
    if (COMMAND_NOTES[name]) parsed.note = COMMAND_NOTES[name]
    commands[name] = parsed
  }

  const grouped = new Set(GROUPS.flatMap((g) => g.commands))
  const all = Object.keys(commands)
  const missing = all.filter((c) => !grouped.has(c))
  const extra = [...grouped].filter((c) => !all.includes(c))
  if (missing.length || extra.length) {
    throw new Error(
      `CLI groups are not exhaustive: missing [${missing.join(', ')}], unknown [${extra.join(', ')}]`,
    )
  }

  return {
    schema: 'limni-cli-reference/v1',
    generated_by: 'scripts/generate-cli-reference.mjs',
    release: snapshot.release,
    version: snapshot.version,
    features: snapshot.features,
    snapshot: SNAPSHOT_PATH,
    root: {
      about,
      usage: 'limni <COMMAND>',
      commands: parseCommandList(sectionBody(root, 'Commands')).filter((c) => c.name !== 'help'),
      options: parseSection(sectionBody(root, 'Options'))
        .filter(({ head }) => head !== '-h, --help')
        .map(({ head, description }) => ({ flags: head, description })),
    },
    feature_gates: FEATURE_GATES,
    groups: GROUPS,
    commands,
  }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function sameJson(a, b) {
  return JSON.stringify(a, null, 2) + '\n' === JSON.stringify(b, null, 2) + '\n'
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

const args = process.argv.slice(2)
const check = args.includes('--check')
const binaryIdx = args.indexOf('--binary')
const binary = binaryIdx !== -1 ? args[binaryIdx + 1] : process.env.LIMNI_BIN
const hasBinary = Boolean(binary && existsSync(resolve(binary)))

let drift = 0

if (hasBinary) {
  const snapshot = capture(resolve(binary))
  const committed = existsSync(SNAPSHOT_PATH) ? readJson(SNAPSHOT_PATH) : null
  if (sameJson(snapshot, committed)) {
    console.log(`cli help snapshot up to date: ${SNAPSHOT_PATH}`)
  } else if (check) {
    drift += 1
    console.error(
      `drift: ${SNAPSHOT_PATH} differs from \`${binary} --help\` (version ${snapshot.version})`,
    )
    if (committed && committed.version !== snapshot.version) {
      console.error(`  version: committed ${committed.version}, binary ${snapshot.version}`)
    }
    const c = committed?.commands ?? {}
    const s = snapshot.commands
    for (const name of new Set([...Object.keys(c), ...Object.keys(s)])) {
      if (!c[name]) console.error(`  new subcommand: ${name}`)
      else if (!s[name]) console.error(`  removed subcommand: ${name}`)
      else if (c[name].help !== s[name].help) console.error(`  changed help: ${name}`)
      else {
        for (const sub of Object.keys(s[name].subcommands ?? {})) {
          if (!c[name].subcommands?.[sub]) console.error(`  new subcommand: ${name} ${sub}`)
        }
      }
    }
  } else {
    writeJson(SNAPSHOT_PATH, snapshot)
    console.log(`captured ${SNAPSHOT_PATH} from ${binary} (${snapshot.version})`)
  }
} else if (binary) {
  console.error(`generate-cli-reference: binary not found: ${binary}`)
  process.exit(2)
}

if (!existsSync(SNAPSHOT_PATH)) {
  if (check) {
    console.error(`generate-cli-reference: missing ${SNAPSHOT_PATH}`)
    process.exit(1)
  }
  console.error(
    `generate-cli-reference: no snapshot at ${SNAPSHOT_PATH}; pass --binary <limni> or set LIMNI_BIN`,
  )
  process.exit(2)
}

const snapshot = readJson(SNAPSHOT_PATH)
const reference = buildReference(snapshot)
const committedRef = existsSync(REFERENCE_PATH) ? readJson(REFERENCE_PATH) : null

if (sameJson(reference, committedRef)) {
  console.log(`cli reference up to date: ${REFERENCE_PATH}`)
} else if (check) {
  drift += 1
  console.error(`drift: ${REFERENCE_PATH} does not match ${SNAPSHOT_PATH}`)
} else {
  writeJson(REFERENCE_PATH, reference)
  console.log(`wrote ${REFERENCE_PATH}`)
}

if (check) {
  if (drift > 0) {
    console.error(
      'generate-cli-reference: drift detected — regenerate with `node scripts/generate-cli-reference.mjs --binary <limni>` and commit',
    )
    process.exit(1)
  }
  console.log('CLI reference is up to date')
}
