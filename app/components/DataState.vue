<script setup lang="ts">
defineProps<{ status: string; hasData: boolean; empty?: boolean; emptyTitle?: string; emptyText?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="status === 'error'" class="card flex flex-col items-start gap-3 p-6">
    <p class="font-semibold">Data gagal dimuat</p>
    <button class="btn" @click="$emit('retry')">Coba lagi</button>
  </div>
  <div v-else-if="!hasData" class="card h-48 animate-pulse bg-sunken" role="status" aria-label="Memuat data" />
  <div v-else-if="empty" class="card flex flex-col items-start gap-1 p-6">
    <p class="font-semibold">{{ emptyTitle }}</p>
    <p class="max-w-prose text-sm text-muted">{{ emptyText }}</p>
    <div class="mt-3 empty:hidden"><slot name="action" /></div>
  </div>
  <slot v-else />
</template>
