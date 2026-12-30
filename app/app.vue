<script setup lang="ts">
import font from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url'

const { theme } = useTheme()
useHead({ htmlAttrs: { 'data-theme': () => (theme.value === 'system' ? undefined : theme.value) }, link: [{ rel: 'preload', as: 'font', type: 'font/woff2', href: font, crossorigin: '' }] })
</script>

<template>
  <NuxtLoadingIndicator color="var(--c-brand)" />
  <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
