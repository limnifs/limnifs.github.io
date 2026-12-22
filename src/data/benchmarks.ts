// Curated snapshot of the LimniFS benchmark scorecard for the website.
//
// Full methodology and every measurement:
//   https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md

export const SCORECARD_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md'

export const BENCH_REPO_URL = 'https://github.com/limnifs/limnifs/tree/main/limnifs-bench'

export const ISSUE_383_URL = 'https://github.com/limnifs/limnifs/issues/383'
export const PASS9_PR_URL = 'https://github.com/limnifs/limnifs/pull/436'

/** Date of the numbers shown on this page (latest re-measurements). */
export const MEASURED_AT = '2026-12-22'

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
  { dataset: 'php source tree', profile: 'max-ratio', limnifs: '8.63%', competitor: '8.80%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'linux source tree', profile: 'max-ratio', limnifs: '10.06%', competitor: '10.35%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'python source tree', profile: 'max-ratio', limnifs: '20.64%', competitor: '20.67%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'gpt2 weights', profile: 'max-ratio', limnifs: '83.36%', competitor: '83.69%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'resnet50 weights', profile: 'max-ratio', limnifs: '92.31%', competitor: '92.51%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'whisper-tiny weights', profile: 'max-ratio', limnifs: '45.17%', competitor: '45.27%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'FITS synthetic', profile: 'max-ratio', limnifs: '25.34%', competitor: '29.47%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'CSV synthetic', profile: 'max-ratio', limnifs: '0.02%', competitor: '2.43%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'WAV synthetic', profile: 'max-ratio', limnifs: '0.02%', competitor: '0.03%', tool: 'tar+zstd-1', verdict: 'win' },
  { dataset: 'taxi CSV', profile: 'max-ratio', limnifs: '11.72%', competitor: '11.98%', tool: 'tar+xz-6', verdict: 'win' },
  {
    dataset: 'tiny-files (50k files)',
    profile: 'max-ratio',
    limnifs: '40.59%',
    competitor: '34.59%',
    tool: 'squashfs-zstd15',
    verdict: 'gap',
    note: 'LimniFS keeps nanosecond mtimes (the corpus has 50k distinct timestamps); at equal second-resolution fidelity it is 13.89% vs 34.59%.',
  },
  { dataset: 'zeros', profile: 'max-ratio', limnifs: '0.00%', competitor: '0.00%', tool: 'every tool', verdict: 'tie' },
  {
    dataset: 'random',
    profile: 'max-ratio',
    limnifs: '100.12%',
    competitor: '100.00%',
    tool: 'squashfs',
    verdict: 'gap',
    note: 'Incompressible data pays framing overhead: 1,425 drop records (50 B each) + 1,425 slice refs (56 B each) = 129 KB on 100 MiB. The payload itself is stored (STORE codec).',
  },
  { dataset: 'repetitive', profile: 'max-ratio', limnifs: '0.00%', competitor: '0.01%', tool: 'tar+zstd-1', verdict: 'win' },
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
 * retired, `/usr/bin/time -l` with RAYON_NUM_THREADS=1, v0.3.85/0.86.
 */
export const EXTRACT_INSTR_ROWS: ExtractInstrRow[] = [
  { dataset: 'taxi-csv', limnifs: '2.97 B', unsquashfs: '4.00 B', ratio: '0.74×' },
  { dataset: 'csv-synthetic', limnifs: '0.26 B', unsquashfs: '0.30 B', ratio: '0.89×' },
  { dataset: 'wav-synthetic', limnifs: '0.07 B', unsquashfs: '0.07 B', ratio: '0.97×' },
  { dataset: 'python source tree', limnifs: '4.77 B', unsquashfs: '4.83 B', ratio: '0.99×' },
  { dataset: 'php source tree', limnifs: '17.31 B', unsquashfs: '18.92 B', ratio: '0.91×' },
  { dataset: 'fits-synthetic', limnifs: '0.44 B', unsquashfs: '0.54 B', ratio: '0.81×' },
  { dataset: 'whisper-tiny', limnifs: '0.83 B', unsquashfs: '1.57 B', ratio: '0.52×' },
  { dataset: 'gpt2 weights', limnifs: '1.57 B', unsquashfs: '5.24 B', ratio: '0.30×' },
  { dataset: 'resnet50 weights', limnifs: '0.20 B', unsquashfs: '1.07 B', ratio: '0.18×' },
  { dataset: 'zeros', limnifs: '0.10 B', unsquashfs: '0.13 B', ratio: '0.77×' },
  { dataset: 'random', limnifs: '0.20 B', unsquashfs: '0.23 B', ratio: '0.89×' },
  { dataset: 'repetitive', limnifs: '0.11 B', unsquashfs: '0.25 B', ratio: '0.46×' },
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
 * load ~30 (shared host; wall readings swing with load). v0.3.86 adds
 * the ninth-pass serial-phase trims on top of these numbers.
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
    label: 'source trees beat tar+xz-6 at max-ratio: php 8.63 vs 8.80, linux 10.06 vs 10.35, python 20.64 vs 20.67',
  },
  {
    value: '~60×',
    label: 'csv-synthetic: max-ratio 0.02% vs tar+xz-6 2.43% — the csv-xform typed columnar transform',
  },
  {
    value: '11.72%',
    label: 'taxi CSV max-ratio — 16 MiB csv-xform segments beat tar+xz-6 (11.98%) with 26% fewer create instructions',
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
