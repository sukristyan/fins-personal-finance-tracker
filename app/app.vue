<script setup lang="ts">
const { theme } = useTheme()
useHead({ htmlAttrs: { 'data-theme': () => (theme.value === 'system' ? undefined : theme.value) } })
</script>

<template>
  <NuxtLoadingIndicator color="var(--c-brand)" />
  <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
