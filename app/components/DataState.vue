<script setup lang="ts">
import type { SkeletonKind } from './SkeletonView.vue'

defineProps<{ skeleton?: SkeletonKind; status: string; hasData: boolean; empty?: boolean; emptyTitle?: string; emptyText?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="status === 'error'" class="card flex flex-col items-start gap-3 p-6">
    <p class="font-semibold">Data gagal dimuat</p>
    <button class="btn" @click="$emit('retry')">Coba lagi</button>
  </div>
  <SkeletonView v-else-if="!hasData" :kind="skeleton" />
  <div v-else-if="empty" class="rise card flex flex-col items-start gap-1 p-6">
    <p class="font-semibold">{{ emptyTitle }}</p>
    <p class="max-w-prose text-sm text-muted">{{ emptyText }}</p>
    <div class="mt-3 empty:hidden"><slot name="action" /></div>
  </div>
  <slot v-else />
</template>
