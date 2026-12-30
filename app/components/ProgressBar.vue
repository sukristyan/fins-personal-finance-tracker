<script setup lang="ts">
const props = defineProps<{ percent: number; label: string; tone?: 'ok' | 'warning' | 'over' }>()
const color = computed(() => ({ ok: 'bg-brand', warning: 'bg-warn', over: 'bg-danger' })[props.tone ?? 'ok'])
const width = computed(() => Math.min(100, Math.max(0, props.percent)))
</script>

<template>
  <div class="h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" :aria-label="label" :aria-valuenow="width" aria-valuemin="0" aria-valuemax="100">
    <div class="grow-x h-full rounded-full transition-[width,background-color] duration-500 ease-out" :class="color" :style="{ width: `${width}%` }" />
  </div>
</template>
