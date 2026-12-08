import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// One persona per site (src/site.js): VITE_SITE=scribe builds nomikos.vroomfogle.com,
// VITE_SITE=andraax builds andraax.vroomfogle.com.
const PAGES = {
  scribe: {
    title: 'Nomikos · The Shadow World Lore Library',
    description:
      'Ask the Scribe of Nomikos about the histories, peoples and places of the Shadow World (Kulthea).',
    icon: 'images/nomikos-library.png',
    theme: 'library',
    themeColor: '#120d1c',
  },
  andraax: {
    title: 'Ask Andraax · Shadow World',
    description:
      'Consult Andraax, ancient Loari Loremaster, about the lore and mysteries of the Shadow World (Kulthea).',
    icon: 'images/andraax-library.png',
    theme: 'andraax',
    themeColor: '#0f0c29',
  },
}
const site = process.env.VITE_SITE || 'scribe'
const page = PAGES[site]
if (!page) throw new Error(`Unknown VITE_SITE ${site}; expected one of ${Object.keys(PAGES)}`)

const sitePage = {
  name: 'site-page',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%SITE_TITLE%', page.title)
      .replaceAll('%SITE_DESCRIPTION%', page.description)
      .replaceAll('%SITE_ICON%', page.icon)
      .replaceAll('%SITE_THEME%', page.theme)
      .replaceAll('%SITE_THEME_COLOR%', page.themeColor),
}

export default defineConfig({
  plugins: [react(), sitePage],
  // The deploy workflow sets BASE_PATH=/ (custom domain at the site root).
  base: process.env.BASE_PATH || '/',
  server: {
    port: 3000,
  },
  build: {
    outDir: 'dist',
    rolldownOptions: {
      output: {
        // Separate vendor chunks so app changes don't bust the library cache.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 3 },
            { name: 'ai-sdk', test: /node_modules[\\/](ai|@ai-sdk|zod|@opentelemetry|@standard-schema)[\\/]/, priority: 2 },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})
