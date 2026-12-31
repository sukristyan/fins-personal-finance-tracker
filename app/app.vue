<script setup lang="ts">
import font from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url'

const { theme } = useTheme()
const lock = useLock()
// Dibuka dalam keadaan terkunci: halamannya baru dibuat setelah kuncinya terbuka, karena server menolak memberi datanya.
const started = ref(lock.value !== 'locked')
watch(lock, (now) => { if (now !== 'locked') started.value = true })
// Warna bilah status di HP mengikuti topbar, termasuk saat tema dipilih sendiri.
const bar = (system: 'light' | 'dark') => ({ light: '#ffffff', dark: '#1a1d1c' })[theme.value === 'system' ? system : theme.value]
useHead({
  htmlAttrs: { 'data-theme': () => (theme.value === 'system' ? undefined : theme.value) },
  link: [{ rel: 'preload', as: 'font', type: 'font/woff2', href: font, crossorigin: '' }],
})
const bars = ['light', 'dark'] as const
if (import.meta.server) useHead({ meta: bars.map((m) => ({ key: `bar-${m}`, name: 'theme-color', media: `(prefers-color-scheme: ${m})`, content: bar(m) })) })
// Diubah langsung; lewat useHead, tag dari server tertinggal dan browser memakai yang lama.
else watch(theme, () => bars.forEach((m) => document.querySelector(`meta[name="theme-color"][media*="${m}"]`)?.setAttribute('content', bar(m))))
</script>

<template>
  <NuxtLoadingIndicator color="var(--c-brand)" />
  <NuxtLayout v-if="started"><NuxtPage /></NuxtLayout>
  <LazyLockScreen v-if="lock !== 'off'" />
</template>
