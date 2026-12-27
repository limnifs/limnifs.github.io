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
  redirects: foldedRedirects,
  vite: {
    plugins: [tailwindcss()],
  },
})
