<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import { formatMonth, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'

const { data, status, refresh } = useFetch('/api/dashboard', instant('/api/dashboard'))
const month = formatMonth(todayJakarta().slice(0, 7))
</script>

<template>
  <div>
    <PageHeader title="Dashboard" />
    <DataState skeleton="dashboard" :status="status" :has-data="!!data" @retry="refresh()">
      <div v-if="data" class="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <section class="card p-5 lg:col-span-5">
          <p class="text-sm text-muted">Total saldo</p>
          <p class="mt-1 text-[clamp(1.5rem,7vw,2.25rem)] leading-tight font-bold tracking-tight wrap-anywhere">{{ formatRupiah(data.totalBalance) }}</p>
          <p v-if="data.totalInvestments" class="mt-2 text-sm text-muted"><NuxtLink to="/investasi" class="link">Tabungan & investasi</NuxtLink> {{ formatRupiah(data.totalInvestments) }} · Total semua <strong class="text-ink">{{ formatRupiah(data.totalBalance + data.totalInvestments) }}</strong></p>
          <dl class="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 border-t border-line pt-4 sm:grid-cols-3">
            <div><dt class="text-xs text-muted">Pemasukan {{ month }}</dt><dd class="font-semibold tabular-nums">{{ formatRupiah(data.month.income) }}</dd></div>
            <div><dt class="text-xs text-muted">Pengeluaran {{ month }}</dt><dd class="font-semibold tabular-nums">{{ formatRupiah(data.month.expense) }}</dd></div>
            <div><dt class="text-xs text-muted">Selisih</dt><dd class="font-semibold tabular-nums">{{ formatRupiah(data.month.income - data.month.expense) }}</dd></div>
          </dl>
        </section>

        <section v-if="data.budgetAlerts.length" class="rounded-xl bg-warn-soft p-4 text-sm text-warn lg:col-span-5">
          <h2 class="flex items-center gap-2"><TriangleAlert class="size-4" />Budget perlu diperhatikan</h2>
          <ul class="mt-2 flex flex-col gap-1">
            <li v-for="b in data.budgetAlerts" :key="b.id">
              {{ b.categoryName }}: {{ b.status === 'over' ? `lewat ${formatRupiah(b.spent - b.amount)}` : `terpakai ${b.percent}%, sisa ${formatRupiah(b.amount - b.spent)}` }}
            </li>
          </ul>
          <NuxtLink to="/budget" class="link mt-2 inline-block text-warn!">Lihat budget</NuxtLink>
        </section>

        <section class="card min-w-0 p-5 lg:col-span-3"><h2 class="mb-4">6 bulan terakhir</h2><TrendChart :data="data.trend" /></section>
        <section class="card min-w-0 p-5 lg:col-span-2"><h2 class="mb-4">Pengeluaran per kategori</h2><CategoryChart :items="data.byCategory" :limit="7" tone="expense" /></section>

        <section class="card min-w-0 overflow-hidden lg:col-span-5">
          <div class="flex items-center justify-between px-4 pt-4 pb-2"><h2>Transaksi terbaru</h2><NuxtLink to="/transaksi" class="link text-sm">Lihat semua</NuxtLink></div>
          <TransactionList v-if="data.recent.length" :items="data.recent" />
          <div v-else class="flex flex-col items-start gap-3 px-4 pt-1 pb-5">
            <p class="text-sm text-muted">Belum ada transaksi. Catat yang pertama untuk mulai melihat ringkasannya.</p>
            <button class="btn" @click="openTransaction()">Catat transaksi</button>
          </div>
        </section>
      </div>
    </DataState>
  </div>
</template>
