<script setup lang="ts">
import { formatDate } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Entry } from '#shared/types'

defineProps<{ title: string; entries: Entry[] }>()
</script>

<template>
  <section v-if="entries.length" class="mt-6">
    <h2 class="mb-1 text-sm">{{ title }}</h2>
    <ul class="divide-y divide-line text-sm">
      <li v-for="e in entries" :key="e.id" class="flex justify-between py-2"><span class="text-muted">{{ formatDate(e.date) }}</span><span class="font-semibold tabular-nums">{{ formatRupiah(e.amount) }}</span></li>
    </ul>
  </section>
</template>
