<script setup lang="ts">
import { CircleCheck, TriangleAlert } from 'lucide-vue-next'

const toasts = useToasts()
</script>

<template>
  <TransitionGroup tag="div" name="toast" class="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+var(--bottom))] z-50 flex flex-col items-center gap-2 md:bottom-6" role="status" aria-live="polite">
    <p v-for="t in toasts" :key="t.id" class="flex max-w-md items-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-surface shadow-lg">
      <component :is="t.bad ? TriangleAlert : CircleCheck" class="size-4 shrink-0" />{{ t.text }}
    </p>
  </TransitionGroup>
</template>
