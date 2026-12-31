#!/usr/bin/env node
// Sync the CI-generated benchmark data published by limnifs/limnifs into
// src/data/. The JSON files are produced by benchmarks/build_dashboard.py from
// raw JSON runs; never edit them by hand in this repo.
//
//   npm run sync:benchmarks          # fetch and update src/data/*.json
//   node scripts/sync-benchmark-data.mjs --check   # exit 1 on drift (CI)
//
// Source: https://github.com/limnifs/limnifs/tree/main/docs/prominence
// Override the raw base with LIMNIFS_RAW_BASE (e.g. a local checkout or a
// branch) — the default is main.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const RAW_BASE =
  process.env.LIMNIFS_RAW_BASE ?? 'https://raw.githubusercontent.com/limnifs/limnifs/main'

const FILES = [
  {
    remote: 'docs/prominence/benchmark-summary.json',
    local: 'src/data/benchmark-summary.json',
    schema: 'limnifs-benchmark-summary/v1',
  },
  {
    remote: 'docs/prominence/competitor-matrix.json',
    local: 'src/data/competitor-matrix.json',
    schema: 'limnifs-competitor-matrix/v1',
  },
]

const check = process.argv.includes('--check')
let drift = 0
let failures = 0

for (const file of FILES) {
  const url = `${RAW_BASE}/${file.remote}`
  let text
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    text = await res.text()
  } catch (error) {
    console.error(`sync-benchmark-data: ${url}: ${error.message}`)
    failures++
    continue
  }
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    console.error(`sync-benchmark-data: ${url}: invalid JSON: ${error.message}`)
    failures++
    continue
  }
  if (data.schema !== file.schema) {
    console.error(
      `sync-benchmark-data: ${url}: unexpected schema ${JSON.stringify(data.schema)} (want ${file.schema})`,
    )
    failures++
    continue
  }
  const remoteText = text.endsWith('\n') ? text : `${text}\n`
  const localPath = resolve(file.local)
  const localText = existsSync(localPath) ? readFileSync(localPath, 'utf8') : ''
  if (localText === remoteText) {
    console.log(`up to date: ${file.local}`)
    continue
  }
  drift++
  if (check) {
    console.error(`drift: ${file.local} differs from ${url}`)
  } else {
    writeFileSync(localPath, remoteText)
    console.log(`updated ${file.local}`)
  }
}

if (failures > 0) {
  console.error(`sync-benchmark-data: ${failures} file(s) could not be fetched/parsed`)
  process.exit(1)
}
if (check) {
  if (drift > 0) {
    console.error(
      `sync-benchmark-data: ${drift} file(s) out of date — run \`npm run sync:benchmarks\` and commit the result`,
    )
    process.exit(1)
  }
  console.log('benchmark data is up to date with limnifs/limnifs main')
} else if (drift === 0) {
  console.log('benchmark data is already up to date')
}
