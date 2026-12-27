import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import tailwindcss from '@tailwindcss/vite'

// The LimniFS engine 0.3.88–0.4.4 release notes were folded into the
// 2026-12-28 digest (src/blog-archive/ holds the archived posts, outside
// the src/pages/blog route glob, so they no longer build, list, or feed).
// Each former URL redirects to the entry for its version in the digest's
// per-version list.
const ENGINE_DIGEST = '2026-12-28-limnifs-engine-0-3-88-0-4-4-release-train'
const FOLDED_ENGINE_NOTES = {
  '2026-12-22-v0.3.88-metadata-xform': 'v0-3-88',
  '2026-12-22-v0.3.89-lmsk-v1-default': 'v0-3-89',
  '2026-12-23-v0.3.90-deepen-real-workloads': 'v0-3-90',
  '2026-12-23-v0.3.91-read-path-dimensions': 'v0-3-91',
  '2026-12-25-v0.3.94-2027-roadmap': 'v0-3-94',
  '2026-12-25-v0.4.0-roadmap-release': 'v0-4-0',
  '2026-12-26-v0.4.2-content-addressed-dictionaries': 'v0-4-2',
  '2026-12-26-v0.4.3-64mib-solid-groups': 'v0-4-3',
  '2026-12-27-v0.4.4-memory-budget-aws-lc-rs-rustcrypto': 'v0-4-4',
}
const foldedRedirects = Object.fromEntries(
  Object.entries(FOLDED_ENGINE_NOTES).map(([slug, anchor]) => [
    `/blog/${slug}`,
    `/blog/${ENGINE_DIGEST}/#${anchor}`,
  ]),
)

// The LimniFS engine 0.3.77–0.3.86 release notes were folded the same way,
// into the digest for that earlier train: src/blog-archive/ holds the
// archived posts, outside the src/pages/blog route glob, so they no longer
// build, list, or feed, and each former URL redirects to the entry for its
// version in that digest's per-version list.
const ENGINE_DIGEST_0_3_77 = '2026-12-28-limnifs-engine-0-3-77-0-3-86-release-train'
const FOLDED_ENGINE_NOTES_0_3_77 = {
  '2026-12-19-v0.3.77-extract-small-files': 'v0-3-77',
  '2026-12-19-v0.3.78-extract-decoders-bulk-survey': 'v0-3-78',
  '2026-12-19-v0.3.79-extract-pass3-bt4-walk': 'v0-3-79',
  '2026-12-20-v0.3.80-extract-pass4': 'v0-3-80',
  '2026-12-20-v0.3.81-cxf2-streaming-num-xform': 'v0-3-81',
  '2026-12-20-v0.3.82-max-ratio-optimal-parser': 'v0-3-82',
  '2026-12-20-v0.3.83-cxf2-integer-kind-fix': 'v0-3-83',
  '2026-12-20-v0.3.84-extract-pass6-zstd-hotloop': 'v0-3-84',
  '2026-12-21-v0.3.85-cxf2-decode-seekable-stream': 'v0-3-85',
  '2026-12-21-v0.3.86-extract-pass9-zstd-scratch-grouping': 'v0-3-86',
}
const foldedRedirects_0_3_77 = Object.fromEntries(
  Object.entries(FOLDED_ENGINE_NOTES_0_3_77).map(([slug, anchor]) => [
    `/blog/${slug}`,
    `/blog/${ENGINE_DIGEST_0_3_77}/#${anchor}`,
  ]),
)

// The early-line version notes (v0.1.0 and v0.2.51) were folded the same
// way, into the digest covering the project's first month: src/blog-archive/
// holds the archived posts, outside the src/pages/blog route glob, so they
// no longer build, list, or feed, and each former URL redirects to the
// entry for its version in that digest's milestone list.
const EARLY_LINE_DIGEST = '2026-12-28-limnifs-0-1-0-0-3-9-the-early-line'
const FOLDED_EARLY_LINE_NOTES = {
  '2026-08-01-v0.1.0-release': 'v0-1-0',
  '2026-08-22-v0.2.51-release': 'v0-2-51',
}
const foldedRedirects_early_line = Object.fromEntries(
  Object.entries(FOLDED_EARLY_LINE_NOTES).map(([slug, anchor]) => [
    `/blog/${slug}`,
    `/blog/${EARLY_LINE_DIGEST}/#${anchor}`,
  ]),
)

// LimniFS — site config
// Served at https://www.limnifs.org (and https://limnifs.github.io).
export default defineConfig({
  site: 'https://www.limnifs.org',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    mdx(),
    sitemap(),
    vue(),
  ],
  build: {
    format: 'directory',
  },
  redirects: {
    ...foldedRedirects,
    ...foldedRedirects_0_3_77,
    ...foldedRedirects_early_line,
  },
  vite: {
    plugins: [tailwindcss()],
  },
})
