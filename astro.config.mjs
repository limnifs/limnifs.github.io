import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import tailwindcss from '@tailwindcss/vite'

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
  vite: {
    plugins: [tailwindcss()],
  },
})
