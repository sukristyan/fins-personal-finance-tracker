<script setup lang="ts">
import { formatRupiah } from '#shared/money'
import type { CategoryTotal } from '#shared/types'

const props = defineProps<{ items: CategoryTotal[]; tone: 'income' | 'expense'; limit?: number }>()
const shown = computed(() => {
  const { items, limit } = props
  if (!limit || items.length <= limit) return items
  const rest = items.slice(limit - 1)
  return [...items.slice(0, limit - 1), { ...rest[0]!, id: 0, name: `${rest.length} kategori lainnya`, total: rest.reduce((s, c) => s + c.total, 0) }]
})
const max = computed(() => Math.max(1, ...shown.value.map((c) => c.total)))
const sum = computed(() => props.items.reduce((s, c) => s + c.total, 0))
const share = (n: number) => `${((n / sum.value) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% dari total`
</script>

<template>
  <ul v-if="items.length" class="flex flex-col gap-3">
    <li v-for="c in shown" :key="c.id" :title="share(c.total)">
      <div class="mb-1 flex justify-between gap-3 text-sm">
        <span class="truncate">{{ c.name }}</span><span class="shrink-0 font-semibold tabular-nums">{{ formatRupiah(c.total) }}</span>
      </div>
      <div class="grow-x h-2 rounded-r transition-[width] duration-500 ease-out" :class="tone === 'income' ? 'bg-income' : 'bg-expense'" :style="{ width: `max(2px, ${(c.total / max) * 100}%)` }" />
    </li>
  </ul>
  <p v-else class="text-sm text-muted">Belum ada {{ tone === 'income' ? 'pemasukan' : 'pengeluaran' }} di periode ini.</p>
</template>
