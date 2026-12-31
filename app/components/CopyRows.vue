<script setup lang="ts">
import { Copy } from 'lucide-vue-next'

defineProps<{ rows: [label: string, value: string][] }>()
</script>

<template>
  <div v-for="[label, value] in rows" :key="label" class="flex items-center gap-2">
    <div class="min-w-0 flex-1"><p class="text-xs text-muted">{{ label }}</p><code class="selectable break-all">{{ value }}</code></div>
    <button type="button" class="btn-icon" :aria-label="`Salin ${label}`" :title="`Salin ${label}`" @click="copyText(value)"><Copy class="size-4.5" /></button>
  </div>
</template>
