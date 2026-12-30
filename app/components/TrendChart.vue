<script setup lang="ts">
import { formatMonth } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { MonthTotal } from '#shared/types'

const props = defineProps<{ data: MonthTotal[] }>()
const active = ref<number | null>(null)
const scroller = ref<HTMLElement>()
// Kalau tidak muat, bulan terbaru yang terlihat lebih dulu.
onMounted(() => { if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth })
const top = computed(() => {
  const max = Math.max(400, ...props.data.flatMap((d) => [d.income, d.expense]))
  const unit = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 4, 6, 8, 10].map((m) => m * unit).find((n) => n >= max)!
})
const ticks = computed(() => [1, 0.75, 0.5, 0.25, 0].map((p) => ({ p, value: top.value * p })))
const shortMonth = (m: string) => formatMonth(m).slice(0, 3)
const showYear = (i: number) => i === 0 || props.data[i]!.month.endsWith('-01')
const height = (n: number) => ({ height: `${(n / top.value) * 100}%`, minHeight: n ? '2px' : '0' })
</script>

<template>
  <div>
    <ul class="mb-4 flex gap-4 text-xs text-muted">
      <li class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-income" />Pemasukan</li>
      <li class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-expense" />Pengeluaran</li>
    </ul>
    <div class="flex">
      <div class="relative mr-2 h-48 w-12 shrink-0 text-right text-[11px] text-muted tabular-nums" aria-hidden="true">
        <span v-for="t in ticks" :key="t.p" class="absolute right-0 -translate-y-1/2" :style="{ top: `${(1 - t.p) * 100}%` }">{{ compact(t.value) }}</span>
      </div>
      <div ref="scroller" class="-mt-2 min-w-0 flex-1 overflow-x-auto pt-2">
        <div class="relative h-48" :style="{ minWidth: `${data.length * 24}px` }">
          <div v-for="t in ticks" :key="t.p" class="absolute inset-x-0 h-px bg-line" :style="{ top: `${(1 - t.p) * 100}%` }" />
          <div class="absolute inset-0 flex">
            <button
              v-for="(d, i) in data" :key="d.month" type="button"
              class="relative flex h-full flex-1 cursor-default items-end justify-center gap-0.5 rounded-t transition-colors hover:bg-sunken/70 focus-visible:bg-sunken/70"
              :aria-label="`${formatMonth(d.month)}: pemasukan ${formatRupiah(d.income)}, pengeluaran ${formatRupiah(d.expense)}`"
              @mouseenter="active = i" @mouseleave="active = null" @focus="active = i" @blur="active = null"
            >
              <span class="w-[30%] max-w-6 grow-y rounded-t bg-income transition-[height] duration-500 ease-out" :style="height(d.income)" />
              <span class="w-[30%] max-w-6 grow-y rounded-t bg-expense transition-[height] duration-500 ease-out" :style="height(d.expense)" />
            </button>
          </div>
        </div>
        <div class="mt-2 flex text-center text-[11px] text-muted" :style="{ minWidth: `${data.length * 24}px` }" aria-hidden="true">
          <span v-for="(d, i) in data" :key="d.month" class="flex-1">{{ shortMonth(d.month) }}<br><span v-if="showYear(i)">{{ d.month.slice(0, 4) }}</span></span>
        </div>
      </div>
    </div>
    <p class="mt-2 min-h-10 text-xs text-muted sm:min-h-5" aria-hidden="true">
      <template v-if="active !== null && data[active]">
        <strong class="text-ink">{{ formatMonth(data[active]!.month) }}</strong> · Masuk {{ formatRupiah(data[active]!.income) }} · Keluar {{ formatRupiah(data[active]!.expense) }}
      </template>
      <template v-else>Pilih salah satu bulan untuk melihat rinciannya.</template>
    </p>
    <details class="mt-2 text-sm">
      <summary class="cursor-pointer text-xs font-semibold text-muted">Lihat sebagai tabel</summary>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full text-right text-xs tabular-nums">
          <thead class="text-muted"><tr><th class="py-1 text-left font-medium">Bulan</th><th class="font-medium">Pemasukan</th><th class="font-medium">Pengeluaran</th></tr></thead>
          <tbody>
            <tr v-for="d in data" :key="d.month" class="border-t border-line"><td class="py-1.5 text-left">{{ formatMonth(d.month) }}</td><td>{{ formatRupiah(d.income) }}</td><td>{{ formatRupiah(d.expense) }}</td></tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>
