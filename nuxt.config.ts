import { execSync } from 'node:child_process'
import tailwindcss from '@tailwindcss/vite'
import { version } from './package.json'

// Dibaca saat build. FINS_COMMIT untuk build tanpa folder .git, misalnya di Docker.
function commit(): string {
  if (process.env.FINS_COMMIT) return process.env.FINS_COMMIT.slice(0, 7)
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return ''
  }
}

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['@fontsource-variable/plus-jakarta-sans', '~/assets/main.css'],
  vite: { plugins: [tailwindcss()] },
  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      ],
      titleTemplate: '%s · Fins',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Fins' },
        { name: 'description', content: 'Pencatatan keuangan pribadi' },
      ],
    },
  },
  runtimeConfig: { public: { version, commit: commit() } },
  typescript: { strict: true },
})
