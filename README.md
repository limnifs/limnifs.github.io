# limnifs.github.io

The LimniFS website at **[www.limnifs.org](https://www.limnifs.org)**.

Built with Astro 7, Vite 8, Tailwind 4 (via the official Vite plugin), and
Vue islands. Long-form content is authored in Astro + MDX. The design
system is lake-themed (limnologic) — warm epilimnion surface, thermocline
gradient, cold hypolimnion deep.

## Site structure

- `/` — homepage with the three-layer cake visualization
- `/about/` — the name, the philosophy, the palette
- `/format/` — the `.lim` image format, dissected
  - `/format/manifest/` — §5 manifest, every byte of the 16-byte header, all 9 sections, Merkle root construction
  - (more sections landing soon)
- `/docs/` — documentation index
- `/adapters/` — multi-language adapter paths (spec-only vs Rust FFI/WASM wrap)
- `/blog/` — placeholder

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
