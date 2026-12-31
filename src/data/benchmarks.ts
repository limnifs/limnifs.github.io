// Curated snapshot of the LimniFS benchmark scorecard for the website.
//
// Full methodology and every measurement:
//   https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md

export const SCORECARD_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md'

export const BENCH_REPO_URL = 'https://github.com/limnifs/limnifs/tree/main/limnifs-bench'

export const REAL_WORKLOADS_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/real-workloads.md'
export const FORMAT_STABILITY_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/format-stability.md'

export const ISSUE_383_URL = 'https://github.com/limnifs/limnifs/issues/383'
export const PASS9_PR_URL = 'https://github.com/limnifs/limnifs/pull/436'

/** Date of the numbers shown on this page (latest re-measurements). */
export const MEASURED_AT = '2026-12-31'

export type Verdict = 'win' | 'parity' | 'gap' | 'tie'

export interface RatioRow {
  dataset: string
  profile: string
  /** LimniFS compression ratio (%), lower is better. */
  limnifs: string
  /** Best non-LimniFS compression ratio (%). */
  competitor: string
  /** Tool that produced `competitor`. */
  tool: string
  verdict: Verdict
  note?: string
}

/** Compression ratio — best LimniFS profile vs the best competitor per dataset. */
export const RATIO_ROWS: RatioRow[] = [
  {
    dataset: 'php source tree',
    profile: 'max-ratio',
    limnifs: '8.37%',
    competitor: '8.80%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '8.3726% (warm-start, #557, 2026-12-29). Strong reference: brotli 1.2.1 q11 lw 8.2849% leads by 0.088 pp.',
  },
  {
    dataset: 'linux source tree',
    profile: 'max-ratio',
    limnifs: '9.92%',
    competitor: '10.35%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '9.9167% over 1,353,499,897 B regular-file bytes (xml-xform, 2026-12-28); the earlier 9.81% used a denominator that included symlink targets. Strong reference: brotli q11 lw 9.6155% leads by 0.299 pp.',
  },
  {
    dataset: 'python source tree',
    profile: 'max-ratio',
    limnifs: '20.14%',
    competitor: '20.67%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '20.1440% (warm-start, #557, 2026-12-29). Strong reference: brotli q11 lw 19.8659% leads by 0.278 pp.',
  },
  {
    dataset: 'gpt2 weights',
    profile: 'max-ratio',
    limnifs: '77.45%',
    competitor: '83.69%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '77.4483% after shuffle+xz (#568, 2026-12-28); archive shuffle+zstd measures 77.1567% over the 17 group dumps (2026-12-31).',
  },
  {
    dataset: 'resnet50 weights',
    profile: 'max-ratio',
    limnifs: '85.11%',
    competitor: '92.51%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '85.1062% after shuffle+xz (#568, 2026-12-28).',
  },
  {
    dataset: 'whisper-tiny weights',
    profile: 'max-ratio',
    limnifs: '43.01%',
    competitor: '45.27%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '43.0074% after shuffle+xz (#568, 2026-12-28).',
  },
  { dataset: 'FITS synthetic', profile: 'max-ratio', limnifs: '25.34%', competitor: '29.47%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'CSV synthetic', profile: 'max-ratio', limnifs: '0.02%', competitor: '2.43%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'WAV synthetic', profile: 'max-ratio', limnifs: '0.02%', competitor: '0.03%', tool: 'tar+zstd-1', verdict: 'win' },
  { dataset: 'taxi CSV', profile: 'max-ratio', limnifs: '11.72%', competitor: '11.98%', tool: 'tar+xz-6', verdict: 'win' },
  {
    dataset: 'Silesia corpus',
    profile: 'max-ratio',
    limnifs: '22.64%',
    competitor: '23.00%',
    tool: '7z -mx9',
    verdict: 'win',
    note: '22.6421% (precomp-deflate v2, 2026-12-30) vs 7z -mx9 22.9967% (−0.3545 pp) and tar+xz-6 23.3550%; dwarfs -l6 25.10%, squashfs-zstd15 29.74%, erofs 42.53%.',
  },
  {
    dataset: 'tiny-files (50k files)',
    profile: 'max-ratio',
    limnifs: '13.73%',
    competitor: '34.59%',
    tool: 'squashfs-zstd15',
    verdict: 'win',
    note: 'Full nanosecond-mtime fidelity: the metadata-xform columnar transform (codec 0x29) takes the 50,000-inode metadata blob from 365 KB to 123 KB; at equal second-resolution fidelity the reference is 13.89%.',
  },
  { dataset: 'zeros', profile: 'max-ratio', limnifs: '0.00%', competitor: '0.00%', tool: 'every tool', verdict: 'tie' },
  {
    dataset: 'random',
    profile: 'max-ratio',
    limnifs: '100.00%',
    competitor: '100.00%',
    tool: 'squashfs',
    verdict: 'parity',
    note: '100.0026% — 2,689 B of framing on 100 MiB of incompressible data (25 STORE drops after incompressible-chunk coalescing; was 128,844 B / 1,425 drops). The payload is stored as-is.',
  },
  { dataset: 'repetitive', profile: 'max-ratio', limnifs: '0.00%', competitor: '0.01%', tool: 'tar+zstd-1', verdict: 'win' },
  {
    dataset: 'enwik9',
    profile: 'max-ratio',
    limnifs: '19.67%',
    competitor: '23.34%',
    tool: 'tar+xz-6',
    verdict: 'win',
    note: '≤19.6685% with PPMd7 on ≥8 MiB non-binary solid groups (v0.4.16, 2026-12-31) — 0.24 pp ahead of brotli 1.2.1 q11 lw 19.9103%, the strongest same-class tool; tar+xz-6 23.3402%, zstd -22 long 21.1525%, 7z -mx9 21.0644%, xz -9e 21.3370%.',
  },
]

export interface ExtractInstrRow {
  dataset: string
  /** Instructions retired, single thread (RAYON_NUM_THREADS=1), billions. */
  limnifs: string
  unsquashfs: string
  /** limni / unsquashfs — below 1.00 means LimniFS retires fewer instructions. */
  ratio: string
}

/**
 * Extract parity (#383, closed 2026-12-21): single-thread instructions
 * retired, `/usr/bin/time -l` with RAYON_NUM_THREADS=1. v0.3.88 pass
 * (perf/452: packed-dictionary unpack + streamed large-slice pipeline),
 * min of 2 interleaved runs on a loaded shared host — ratios are the
 * stable signal; absolute counts are inflated by load.
 */
export const EXTRACT_INSTR_ROWS: ExtractInstrRow[] = [
  { dataset: 'taxi-csv', limnifs: '2.70 B', unsquashfs: '3.90 B', ratio: '0.69×' },
  { dataset: 'csv-synthetic', limnifs: '0.26 B', unsquashfs: '0.30 B', ratio: '0.84×' },
  { dataset: 'wav-synthetic', limnifs: '0.06 B', unsquashfs: '0.07 B', ratio: '0.88×' },
  { dataset: 'python source tree', limnifs: '4.43 B', unsquashfs: '4.61 B', ratio: '0.96×' },
  { dataset: 'php source tree', limnifs: '16.39 B', unsquashfs: '18.91 B', ratio: '0.87×' },
  { dataset: 'fits-synthetic', limnifs: '0.44 B', unsquashfs: '0.55 B', ratio: '0.79×' },
  { dataset: 'whisper-tiny', limnifs: '0.59 B', unsquashfs: '1.56 B', ratio: '0.38×' },
  { dataset: 'gpt2 weights', limnifs: '0.73 B', unsquashfs: '5.06 B', ratio: '0.14×' },
  { dataset: 'resnet50 weights', limnifs: '0.13 B', unsquashfs: '1.06 B', ratio: '0.13×' },
  { dataset: 'zeros', limnifs: '0.09 B', unsquashfs: '0.13 B', ratio: '0.69×' },
  { dataset: 'random', limnifs: '0.14 B', unsquashfs: '0.20 B', ratio: '0.70×' },
  { dataset: 'repetitive', limnifs: '0.10 B', unsquashfs: '0.23 B', ratio: '0.46×' },
]

export interface ExtractWallRow {
  dataset: string
  /** min wall seconds, 5-rep interleaved A/B. */
  limnifs: string
  unsquashfs: string
  /** unsquashfs / LimniFS at min wall — above 1.00 means LimniFS is faster. */
  speed: string
}

/**
 * Extract wall A/B — v0.3.85 release binary, 5 reps interleaved, host
 * load ~30 (shared host; wall readings swing with load). v0.3.86–v0.3.88
 * add further serial-phase, packed-dictionary and streamed-pipeline trims
 * on top of these numbers.
 */
export const EXTRACT_WALL_ROWS: ExtractWallRow[] = [
  { dataset: 'whisper-tiny', limnifs: '0.037 s', unsquashfs: '0.053 s', speed: '1.43×' },
  { dataset: 'repetitive', limnifs: '0.019 s', unsquashfs: '0.028 s', speed: '1.47×' },
  { dataset: 'gpt2 weights', limnifs: '0.122 s', unsquashfs: '0.168 s', speed: '1.38×' },
  { dataset: 'resnet50 weights', limnifs: '0.027 s', unsquashfs: '0.035 s', speed: '1.30×' },
  { dataset: 'zeros', limnifs: '0.019 s', unsquashfs: '0.020 s', speed: '1.05×' },
  { dataset: 'wav-synthetic', limnifs: '0.010 s', unsquashfs: '0.010 s', speed: '1.00×' },
  { dataset: 'random', limnifs: '0.026 s', unsquashfs: '0.025 s', speed: '0.96×' },
  { dataset: 'php source tree', limnifs: '1.318 s', unsquashfs: '1.265 s', speed: '0.96×' },
  { dataset: 'python source tree', limnifs: '0.330 s', unsquashfs: '0.314 s', speed: '0.95×' },
  { dataset: 'taxi-csv', limnifs: '0.110 s', unsquashfs: '0.104 s', speed: '0.95×' },
  { dataset: 'fits-synthetic', limnifs: '0.026 s', unsquashfs: '0.024 s', speed: '0.92×' },
  { dataset: 'csv-synthetic', limnifs: '0.016 s', unsquashfs: '0.013 s', speed: '0.81×' },
]

export interface CreateHighlight {
  value: string
  label: string
}

/** Verified create-side results from the 2026 performance programme. */
export const CREATE_HIGHLIGHTS: CreateHighlight[] = [
  {
    value: '1.93 s',
    label: 'create a 100k-file / 105 MB tree (median of 5, v0.3.78) — mksquashfs takes 104.7–108.4 s: 54–56× faster',
  },
  {
    value: '3/3',
    label: 'source trees beat tar+xz-6 at max-ratio: php 8.37 vs 8.80, linux 9.92 vs 10.35, python 20.14 vs 20.67 (scorecard, 2026-12-29/30)',
  },
  {
    value: '11.42% / 24.74% / 13.85% / 29.88%',
    label: 'balanced (default) after the 8 MiB ZSTD-6 solid-window groups: php / python / linux / silesia, within 0.15 pp of squashfs-zstd15 on silesia (v0.4.11, scorecard 2026-12-30)',
  },
  {
    value: '~60×',
    label: 'csv-synthetic: max-ratio 0.02% vs tar+xz-6 2.43% — the csv-xform typed columnar transform',
  },
  {
    value: '−29%',
    label: 'balanced create instructions: php −29.0%, python −24.8%, taxi-csv −13.8% (v0.3.88) — dictionary and brotli passes off, faster csv-xform encode',
  },
]

export const READ_PERF_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/read-performance.md'

export interface ReadProfileRow {
  profile: string
  image: string
  ratio: string
  create: string
  seqRead: string
  randomRead: string
  decodeUnit: string
}

/**
 * Same file (gpt2 model.safetensors, 548,105,171 B), four profiles —
 * `limnifs-bench readbench`: CPU time on a shared host (load ~80–100,
 * median of 3 runs); disk bytes exact. The balanced row is the #637
 * solid-window profile re-measured 2026-12-30 (8 MiB zstd-6 group).
 */
export const READ_PROFILE_ROWS: ReadProfileRow[] = [
  { profile: 'max-speed', image: '512.8 MB', ratio: '93.56%', create: '4.3 s CPU', seqRead: '653 MB/s', randomRead: '72 µs', decodeUnit: '4 KiB chunks' },
  { profile: 'balanced', image: '498.6 MB', ratio: '90.97%', create: '1.76 s CPU', seqRead: '1855 MB/s', randomRead: '415 µs', decodeUnit: '8 MiB zstd-6 group' },
  { profile: 'max-ratio-fast', image: '462.0 MB', ratio: '84.29%', create: '12.5 s CPU', seqRead: '186 MB/s', randomRead: '34 ms', decodeUnit: '8 MiB zstd-19 group' },
  { profile: 'max-ratio', image: '456.8 MB', ratio: '83.34%', create: '208 s CPU', seqRead: '~2 MB/s', randomRead: '3.3 s (gpt2)', decodeUnit: '64 MiB xz group' },
]

export interface ReadCompareRow {
  metric: string
  mono: string
  seek: string
}

/** `limnifs-bench readcompare` — monolithic vs seekable (19.5 MiB LZ4 fixture, 8 KiB windows). */
export const READ_COMPARE_ROWS: ReadCompareRow[] = [
  { metric: 'First 8 KiB window', mono: '46.7 ms', seek: '0.35 ms' },
  { metric: 'Cold windowed', mono: '0.2 MB/s', seek: '29.6 MB/s' },
  { metric: 'Warm windowed', mono: '5687 MB/s', seek: '5173 MB/s' },
  { metric: 'Sequential extract', mono: '340 MB/s', seek: '766 MB/s' },
  { metric: 'Frames decoded per window', mono: '—', seek: '1.03' },
]

export interface FrameRow {
  framing: string
  image: string
  ratio: string
  create: string
  randomRead: string
  seqRead: string
}

/**
 * Archive-tier frame size (#477, opt-in `seekable_solid_groups`; built in
 * as the `max-ratio-seekable` profile, #481): python corpus (99,829,285 B),
 * max-ratio, `limnifs-bench framewrite` + `readbench`; CPU time on a shared
 * host, disk bytes exact. Create CPU is after the #482 frame-sized codec
 * probe (the group codec is picked on one frame; image bytes unchanged).
 * The 64 MiB solid row is the #543 (v0.4.3) re-measurement at the current
 * default; the frame rows are the #477/#481 session at the 32 MiB baseline.
 */
export const FRAME_ROWS: FrameRow[] = [
  { framing: '64 MiB solid (default)', image: '20.30 MB', ratio: '20.33%', create: '44.6 s', randomRead: '1.14 s', seqRead: '1.06 s' },
  { framing: '8 MiB frames', image: '21.06 MB', ratio: '21.09%', create: '54.1 s', randomRead: '0.19 s', seqRead: '0.34 s' },
  { framing: '4 MiB frames (max-ratio-seekable)', image: '21.33 MB', ratio: '21.36%', create: '42.8 s', randomRead: '0.14 s', seqRead: '0.21 s' },
  { framing: '2 MiB frames', image: '21.72 MB', ratio: '21.76%', create: '39.6 s', randomRead: '0.071 s', seqRead: '0.18 s' },
]

export interface ArchiveFrameRow {
  tree: string
  maxRatio: string
  archive: string
  delta: string
  coldRead: string
}

/**
 * v0.4.16 `archive` / `max-ratio-blocks` — per-class adaptive LMSK v2 frames
 * (#658, 2026-12-31): 4 MiB brotli-lw frames for text-class groups and 2 MiB
 * shuffle+zstd frames for weight-class groups. Bounded trees; cold 8 KiB read
 * is single-thread CPU; compare with `max-ratio` whole-group decode
 * (206 ms–1.1 s). Disk bytes exact.
 */
export const ARCHIVE_FRAME_ROWS: ArchiveFrameRow[] = [
  {
    tree: 'python representative (615 files, 10,983,539 B)',
    maxRatio: '17.94%',
    archive: '19.49%',
    delta: '+1.54 pp',
    coldRead: '21.4 ms (max-ratio 206 ms)',
  },
  {
    tree: 'python largest files (12,523,674 B)',
    maxRatio: '32.70%',
    archive: '34.66%',
    delta: '+1.95 pp',
    coldRead: '35.5 ms',
  },
  {
    tree: 'gpt2 8 MiB slice (8,388,608 B)',
    maxRatio: '85.62%',
    archive: '85.44%',
    delta: '−0.18 pp',
    coldRead: '7.3 ms',
  },
  {
    tree: 'gpt2 17 group dumps (548,105,171 B)',
    maxRatio: '77.4483%',
    archive: '77.1567%',
    delta: '−0.29 pp',
    coldRead: '3.7 ms per 2 MiB frame',
  },
]

export const TOOLS: [string, string][] = [
  ['tar+xz-6', 'tar -cf - | xz -6 — the strongest general-purpose archiver baseline'],
  ['squashfs-zstd15', 'mksquashfs -comp zstd -Xcompression-level 15'],
  ['squashfs', 'mksquashfs -comp zstd at its tuned level'],
  ['dwarfs -l6', 'DwarFS at level 6 (deduplicating filesystem image)'],
  ['erofs', 'EROFS with lz4hc (kernel filesystem image)'],
  ['tar+zstd-1', 'tar -cf - | zstd -1 — the fast archiver baseline'],
]
