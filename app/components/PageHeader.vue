<script setup lang="ts">
const props = defineProps<{ title: string; text?: string }>()
useHead({ title: () => props.title })
</script>

<template>
  <header class="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
    <div class="min-w-0">
      <h1 class="flex min-h-11 items-center">{{ title }}</h1>
      <p v-if="text" class="flex max-w-prose items-center text-sm text-muted">{{ text }}<slot name="after-text" /></p>
    </div>
    <div class="flex shrink-0 flex-wrap gap-2 empty:hidden max-sm:w-full max-sm:*:flex-1"><slot /></div>
  </header>
</template>
