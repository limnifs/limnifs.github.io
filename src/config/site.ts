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
  { label: 'Format', href: '/format/' },
  { label: 'Spec', href: '/spec/' },
  { label: 'Performance', href: '/performance/' },
  { label: 'Scenarios', href: '/scenarios/' },
  { label: 'Adapters', href: '/adapters/' },
  { label: 'Demo', href: '/demo/' },
  { label: 'WASM ops', href: '/wasm-demo/' },
  { label: 'Blog', href: '/blog/' },
  { label: 'About', href: '/about/' },
]

export const FOOTER_LINKS = {
  Project: [
    { label: 'Format', href: '/format/' },
    { label: 'Spec', href: '/spec/' },
    { label: 'Performance', href: '/performance/' },
    { label: 'Documentation', href: '/docs/' },
    { label: 'Adapters', href: '/adapters/' },
    { label: 'Demo', href: '/demo/' },
    { label: 'WASM ops', href: '/wasm-demo/' },
    { label: 'About', href: '/about/' },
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
    { label: 'RSS', href: '/rss.xml' },
  ],
}
