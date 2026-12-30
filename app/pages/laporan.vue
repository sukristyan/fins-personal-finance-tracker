<script setup lang="ts">
import { Download, Upload } from 'lucide-vue-next'
import { monthRange, shiftMonth, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'

const month = todayJakarta().slice(0, 7)
const year = month.slice(0, 4)
const presets = {
  month: { label: 'Bulan ini', ...monthRange(month) },
  last: { label: 'Bulan lalu', ...monthRange(shiftMonth(month, -1)) },
  quarter: { label: '3 bulan terakhir', from: `${shiftMonth(month, -2)}-01`, to: monthRange(month).to },
  year: { label: 'Tahun ini', from: `${year}-01-01`, to: `${year}-12-31` },
}
const preset = ref<keyof typeof presets | 'custom'>('month')
const range = reactive({ from: presets.month.from, to: presets.month.to })
watch(preset, (p) => { if (p !== 'custom') Object.assign(range, { from: presets[p].from, to: presets[p].to }) })
const valid = computed(() => !!range.from && !!range.to && range.from <= range.to)
// Rentang yang belum lengkap tidak dikirim; laporan terakhir tetap tampil.
const query = ref({ ...range })
watch(range, () => { if (valid.value) query.value = { ...range } })
const { data, error: loadError, status, refresh } = useFetch('/api/reports', { lazy: true, query })
const last = useLatest(data)
const exportUrl = computed(() => `/api/export?${new URLSearchParams(query.value)}`)
const rangeError = computed(() => (!valid.value ? 'Tanggal awal harus sebelum tanggal akhir.' : loadError.value?.statusCode === 422 ? errorMessage(loadError.value) : ''))

const { busy, error, run } = useAction()
const open = ref(false)
const file = ref<File>()
const upload = () => run(async () => {
  const { imported } = await send<{ imported: number }>('POST', '/api/import', { csv: (await file.value?.text()) ?? '' })
  open.value = false
  toast(`${imported} transaksi diimpor`)
  await refreshNuxtData()
})
function openImport() { file.value = undefined; error.value = ''; open.value = true }
</script>

<template>
  <div>
    <PageHeader title="Laporan">
      <button class="btn" @click="openImport"><Upload class="size-4" />Impor CSV</button>
      <a class="btn" :href="exportUrl" download><Download class="size-4" />Ekspor CSV</a>
    </PageHeader>
    <div class="mb-4 grid grid-cols-2 gap-3 sm:max-w-xl sm:grid-cols-3">
      <label class="field col-span-2 sm:col-span-1"><span class="text-xs text-muted">Periode</span><select v-model="preset" class="input"><option v-for="(p, k) in presets" :key="k" :value="k">{{ p.label }}</option><option value="custom">Pilih tanggal</option></select></label>
      <label class="field max-[22.5rem]:col-span-2"><span class="text-xs text-muted">Dari</span><input v-model="range.from" type="date" class="input" @input="preset = 'custom'"></label>
      <label class="field max-[22.5rem]:col-span-2"><span class="text-xs text-muted">Sampai</span><input v-model="range.to" type="date" class="input" @input="preset = 'custom'"></label>
    </div>
    <p v-if="rangeError" role="alert" class="mb-4 text-sm text-danger">{{ rangeError }}</p>
    <DataState skeleton="report" v-else :status="status" :has-data="!!last" @retry="refresh()">
      <div v-if="last" class="grid grid-cols-1 gap-4 md:grid-cols-2 transition-opacity" :class="{ 'opacity-60': status === 'pending' }">
        <dl class="card grid gap-4 p-5 sm:grid-cols-3 md:col-span-2">
          <div><dt class="text-xs text-muted">Pemasukan</dt><dd class="text-xl font-bold">{{ formatRupiah(last.income) }}</dd></div>
          <div><dt class="text-xs text-muted">Pengeluaran</dt><dd class="text-xl font-bold">{{ formatRupiah(last.expense) }}</dd></div>
          <div><dt class="text-xs text-muted">Selisih</dt><dd class="text-xl font-bold">{{ formatRupiah(last.net) }}</dd></div>
        </dl>
        <section v-if="last.byMonth.length > 1" class="card min-w-0 p-5 md:col-span-2"><h2 class="mb-4">Per bulan</h2><TrendChart :data="last.byMonth" /></section>
        <section class="card min-w-0 p-5"><h2 class="mb-4">Pengeluaran per kategori</h2><CategoryChart :items="last.byCategory.filter((c) => c.type === 'expense')" tone="expense" /></section>
        <section class="card min-w-0 p-5"><h2 class="mb-4">Pemasukan per kategori</h2><CategoryChart :items="last.byCategory.filter((c) => c.type === 'income')" tone="income" /></section>
      </div>
    </DataState>
    <AppModal v-model:open="open" title="Impor transaksi dari CSV">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="upload">
        <div class="text-sm text-muted">
          <p>Kolom yang dibutuhkan:</p>
          <code class="mt-1 block rounded-lg bg-sunken p-3 text-xs break-words text-ink">tanggal, tipe, jumlah, dompet, dompet_tujuan, kategori, catatan</code>
          <p class="mt-2">Tanggal memakai format 2027-01-31. Tipe berisi pemasukan, pengeluaran, atau transfer. Nama dompet dan kategori harus sudah ada. Jika satu baris salah, tidak ada yang disimpan.</p>
        </div>
        <label class="field">File CSV<input type="file" accept=".csv,text/csv" required class="input py-2" @change="file = ($event.target as HTMLInputElement).files?.[0]"></label>
        <FormActions :busy="busy" :error="error" label="Impor" @cancel="open = false" />
      </form>
    </AppModal>
  </div>
</template>
