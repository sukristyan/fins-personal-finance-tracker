<script setup lang="ts">
const props = defineProps<{ title: string; text?: string }>()
useHead({ title: () => props.title })
</script>

<template>
  <header class="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="text" class="mt-1 max-w-prose text-sm text-muted">{{ text }}</p>
    </div>
    <div class="flex flex-wrap gap-2"><slot /></div>
  </header>
</template>
