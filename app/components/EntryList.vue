<script setup lang="ts">
import { Trash2 } from 'lucide-vue-next'
import { formatDate } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Entry } from '#shared/types'

defineProps<{ title: string; entries: Entry[] | null; label?: (entry: Entry) => string }>()
defineEmits<{ remove: [entry: Entry] }>()
</script>

<template>
  <div v-if="!entries" class="skeleton mt-6 flex flex-col gap-4" role="status" aria-label="Memuat riwayat"><span class="sk h-3.5 w-20" /><span v-for="n in 2" :key="n" class="flex justify-between"><span class="sk h-3.5 w-28" /><span class="sk h-3.5 w-24" /></span></div>
  <section v-else-if="entries.length" class="rise mt-6">
    <h2 class="mb-1 text-sm">{{ title }}</h2>
    <ul class="divide-y divide-line text-sm">
      <li v-for="e in entries" :key="e.id" class="flex items-center gap-1"><span class="flex-1 text-muted">{{ formatDate(e.date) }}<template v-if="label"> · {{ label(e) }}</template></span><span class="font-semibold tabular-nums">{{ formatRupiah(e.amount) }}</span><button type="button" class="btn-icon btn-icon-danger" :aria-label="`Hapus catatan ${formatDate(e.date)}`" @click="$emit('remove', e)"><Trash2 class="size-4" /></button></li>
    </ul>
  </section>
</template>
