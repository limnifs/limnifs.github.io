export const SITE = {
  name: 'LimniFS',
  title: 'LimniFS — Layered, Immutable, Merkle-rooted, Network Image filesystem',
  description:
    'LimniFS is a content-addressed, compressed, immutable filesystem image format. The .lim file format, dissected bit by bit. Spec-first; Rust-native; multi-language adapters.',
  url: 'https://www.limnifs.org',
  tagline: 'A lake for your data. Layered, immutable, content-addressed.',
  github: 'https://github.com/limnifs',
  primaryRepo: 'https://github.com/limnifs/limnifs',
  specRepo: 'https://github.com/limnifs/spec',
  pythonRepo: 'https://github.com/limnifs/limnifs-py',
  frozen2Repo: 'https://github.com/limnifs/limnifs-frozen2',
  docs: '/docs/',
  contactEmail: 'hello@limnifs.org',
  legal: {
    name: 'Ribose',
    tos: '/terms/',
    privacy: '/privacy/',
  },
}

export interface NavItem {
  label: string
  href: string
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Product', href: '/product/' },
  { label: 'Use cases', href: '/use-cases/' },
  { label: 'Audiences', href: '/audiences/' },
  { label: 'Performance', href: '/performance/' },
  { label: 'Compare', href: '/compare/' },
  { label: 'Docs', href: '/docs/' },
  { label: 'Spec', href: '/spec/' },
  { label: 'Blog', href: '/blog/' },
]

export const FOOTER_LINKS = {
  Project: [
    { label: 'Product', href: '/product/' },
    { label: 'Format guide', href: '/format/' },
    { label: 'Specification', href: '/spec/' },
    { label: 'Performance', href: '/performance/' },
    { label: 'Benchmark dashboard', href: '/benchmarks/' },
    { label: 'Compare', href: '/compare/' },
    { label: 'Documentation', href: '/docs/' },
    { label: 'Get started', href: '/get-started/' },
    { label: 'Read this archive in 20 years', href: '/longevity/' },
  ],
  Audiences: [
    { label: 'AI & ML infrastructure', href: '/audiences/ai-ml-infrastructure/' },
    { label: 'Platform & image engineering', href: '/audiences/platform-image-engineering/' },
    { label: 'Backup, archive & storage', href: '/audiences/backup-archive/' },
    { label: 'Security & supply chain', href: '/audiences/security-supply-chain/' },
    { label: 'Embedded, edge & WASM', href: '/audiences/embedded-edge-wasm/' },
  ],
  'Use cases': [
    { label: 'Model distribution', href: '/use-cases/model-distribution/' },
    { label: 'Image distribution', href: '/use-cases/image-distribution/' },
    { label: 'Backup & snapshots', href: '/use-cases/backup-and-snapshots/' },
    { label: 'Long-term archival', href: '/use-cases/long-term-archival/' },
    { label: 'Remote & cloud reads', href: '/use-cases/remote-and-cloud-reads/' },
    { label: 'Reproducible builds', href: '/use-cases/reproducible-builds/' },
    { label: 'Regulated & sovereign', href: '/use-cases/regulated-data/' },
  ],
  Repositories: [
    { label: 'limnifs/limnifs (Rust)', href: SITE.primaryRepo },
    { label: 'limnifs/spec', href: SITE.specRepo },
    { label: 'limnifs/limnifs-py', href: SITE.pythonRepo },
    { label: 'limnifs/limnifs-frozen2', href: SITE.frozen2Repo },
  ],
  Community: [
    { label: 'GitHub org', href: SITE.github },
    { label: 'Report an issue', href: `${SITE.primaryRepo}/issues` },
    { label: 'Adapters', href: '/adapters/' },
    { label: 'Demo', href: '/demo/' },
    { label: 'WASM ops', href: '/wasm-demo/' },
    { label: 'About', href: '/about/' },
    { label: 'RSS', href: '/rss.xml' },
  ],
}
