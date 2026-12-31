# limnifs.github.io

The LimniFS website at **[www.limnifs.org](https://www.limnifs.org)**.

Built with Astro 7, Vite 8, Tailwind 4 (via the official Vite plugin), and
Vue islands. Long-form content is authored in Astro + MDX. The design
system is lake-themed (limnologic) — warm epilimnion surface, thermocline
gradient, cold hypolimnion deep.

## Site structure

- `/` — homepage with the three-layer cake visualization, audience and use-case entry points
- `/product/` — what LimniFS is, the three layers, profiles, scope and limits
- `/audiences/` — who it is for: AI & ML infrastructure, platform & image engineering,
  backup/archive & storage, security & supply chain, embedded/edge & WASM
- `/use-cases/` — what teams do: model distribution, image distribution,
  backup & snapshots, long-term archival, remote & cloud reads, reproducible builds,
  regulated & sovereign deployments
- `/get-started/` — install, first image, feature flags, platform targets
- `/format/` — the `.lim` image format, dissected
  - `/format/manifest/` — §5 manifest, every byte of the 16-byte header, all 9 sections, Merkle root construction
  - (more sections landing soon)
- `/docs/` — documentation index
- `/spec/` — the normative specification sections
- `/performance/` — measured ratios, read path, create speed, real workloads
- `/adapters/` — multi-language adapter paths (spec-only vs Rust FFI/WASM wrap)
- `/longevity/` — reading an archive in 20 years (frozen v1 spec, pinned vectors, independent reader)
- `/scenarios/` — redirects to `/use-cases/` (the old page is kept in `src/scenarios-archive/`)
- `/blog/` — release notes and engineering posts

## Development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to ./dist
npm run preview  # preview the built site
```

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which builds
the site and deploys to GitHub Pages. The custom domain
`www.limnifs.org` is set via `public/CNAME`.

## Source-of-truth

The authoritative multi-file spec for the LimniFS format lives at
[limnifs/spec](https://github.com/limnifs/spec) — concepts, wire-format,
bit-level, algorithms, conformance, multi-language adapter guides. This
website presents the same information in a polished, navigable form;
when they disagree, the spec wins.

## License

Apache-2.0 OR MIT. No GPL-3 anywhere.
