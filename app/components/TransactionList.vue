<script setup lang="ts">
import { ArrowLeftRight } from 'lucide-vue-next'
import { formatDate } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Transaction } from '#shared/types'

defineProps<{ items: Transaction[] }>()
const sign = { income: '+', expense: '−', transfer: '' }
const title = (t: Transaction) => t.note || t.categoryName || 'Transfer'
</script>

<template>
  <ul class="divide-y divide-line">
    <li v-for="t in items" :key="t.id">
      <button type="button" class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken/60 active:bg-sunken" :aria-label="`Ubah transaksi ${title(t)}`" @click="openTransaction(t)">
        <ArrowLeftRight v-if="t.type === 'transfer'" class="size-3 shrink-0 text-muted" />
        <span v-else class="size-3 shrink-0 rounded-full" :style="{ background: t.categoryColor! }" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-semibold">{{ title(t) }}</span>
          <span class="block truncate text-xs text-muted">
            {{ formatDate(t.date) }} · <template v-if="t.type === 'transfer'">{{ t.walletName }} ke {{ t.toWalletName }}</template>
            <template v-else>{{ t.note ? `${t.categoryName} · ` : '' }}{{ t.walletName }}</template>
          </span>
        </span>
        <span class="shrink-0 text-sm font-semibold tabular-nums" :class="{ 'text-brand': t.type === 'income', 'text-muted': t.type === 'transfer' }">
          {{ sign[t.type] }}{{ formatRupiah(t.amount) }}
        </span>
      </button>
    </li>
  </ul>
</template>
