import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: 'public',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        orizon: resolve(__dirname, 'orizon.html'),
        scout: resolve(__dirname, 'scout.html'),
        templateSite: resolve(__dirname, 'template-site.html'),
        legal: resolve(__dirname, 'mentions-legales.html'),
      },
    },
  },
})
