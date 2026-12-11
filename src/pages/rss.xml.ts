import rss from '@astrojs/rss'
import type { APIContext } from 'astro'

interface BlogFrontmatter {
  title: string
  description: string
  pubDate: string
  tags?: string[]
}

export async function GET(context: APIContext) {
  const posts = Object.entries(
    import.meta.glob<{ frontmatter: BlogFrontmatter }>('./blog/*.mdx', { eager: true }),
  )
    .map(([file, mod]) => ({
      slug: file.replace(/^\.\/blog\//, '').replace(/\.mdx$/, ''),
      title: mod.frontmatter.title,
      description: mod.frontmatter.description,
      pubDate: mod.frontmatter.pubDate,
    }))
    .sort((a, b) => new Date(b.pubDate).valueOf() - new Date(a.pubDate).valueOf())

  return rss({
    title: 'LimniFS Blog',
    description:
      'LimniFS project blog. Design rationale, format decisions, release notes.',
    site: context.site ?? new URL('https://www.limnifs.org'),
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: new Date(post.pubDate),
      link: `/blog/${post.slug}/`,
    })),
    customData: '<language>en-us</language>',
  })
}
