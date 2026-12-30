<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { FlowType, Recurring } from '#shared/types'

const { data, status, refresh } = useFetch('/api/recurring', instant('/api/recurring'))
const { data: wallets } = useFetch('/api/wallets', instant('/api/wallets'))
const { data: categories } = useFetch('/api/categories', instant('/api/categories'))
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Recurring | null>(null)
const form = reactive({
  type: 'expense' as FlowType, amount: null as number | null, walletId: null as number | null, categoryId: null as number | null,
  note: '', frequency: 'monthly' as Recurring['frequency'], nextDate: '', endDate: '', active: true,
})
const usable = computed(() => wallets.value?.filter((w) => !w.archived || w.id === editing.value?.walletId) ?? [])
const options = computed(() => categories.value?.filter((c) => c.type === form.type) ?? [])
function edit(r: Recurring | null) {
  editing.value = r
  error.value = ''
  Object.assign(form, {
    type: r?.type ?? 'expense', amount: r?.amount ?? null, walletId: r?.walletId ?? usable.value[0]?.id ?? null, categoryId: r?.categoryId ?? null,
    note: r?.note ?? '', frequency: r?.frequency ?? 'monthly', nextDate: r?.nextDate ?? todayJakarta(), endDate: r?.endDate ?? '', active: r?.active ?? true,
  })
  open.value = true
}
function setType(t: FlowType) { form.type = t; form.categoryId = null }
const save = () => run(async () => {
  const id = editing.value?.id
  const { recorded } = await send<{ recorded: number }>(id ? 'PUT' : 'POST', id ? `/api/recurring/${id}` : '/api/recurring', { ...form, endDate: form.endDate || null })
  open.value = false
  toast(recorded ? `Jadwal disimpan, ${recorded} transaksi langsung dicatat` : 'Jadwal disimpan')
  await refreshNuxtData()
})
</script>

<template>
  <div>
    <PageHeader title="Transaksi berulang" text="Dicatat otomatis saat jatuh tempo, termasuk yang terlewat ketika aplikasi sedang mati."><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah jadwal</button></PageHeader>
    <DataState skeleton="list" :status="status" :has-data="!!data" :empty="!data?.length" empty-title="Belum ada jadwal" empty-text="Cocok untuk gaji, sewa, cicilan, dan langganan yang nilainya tetap." @retry="refresh()">
      <ul class="card divide-y divide-line">
        <li v-for="r in data" :key="r.id" class="flex items-center gap-1 py-3 pr-2 pl-4">
          <div class="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <div class="min-w-0 sm:flex-1">
              <p class="flex items-center gap-2"><span class="truncate text-sm font-semibold">{{ r.note || r.categoryName }}</span><span v-if="!r.active" class="badge bg-sunken text-muted">Berhenti</span></p>
              <p class="text-xs text-muted">{{ frequencies[r.frequency] }} · {{ r.walletName }}<template v-if="r.active"> · berikutnya {{ formatDate(r.nextDate) }}</template></p>
            </div>
            <span class="text-sm font-semibold tabular-nums" :class="{ 'text-brand': r.type === 'income' }">{{ r.type === 'income' ? '+' : '−' }}{{ formatRupiah(r.amount) }}</span>
          </div>
          <button class="btn-icon" :aria-label="`Ubah ${r.note || r.categoryName}`" @click="edit(r)"><Pencil class="size-4" /></button>
          <button class="btn-icon btn-icon-danger -ml-2" :aria-label="`Hapus ${r.note || r.categoryName}`" @click="remove(`/api/recurring/${r.id}`, 'jadwal ini', 'Transaksi yang sudah tercatat tetap ada.')"><Trash2 class="size-4" /></button>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah jadwal' : 'Tambah jadwal'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <SegTabs :model-value="form.type" :options="[['expense', txTypes.expense], ['income', txTypes.income]]" label="Tipe" @update:model-value="setType" />
        <label class="field">Jumlah<MoneyInput v-model="form.amount" /></label>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label class="field">Dompet<select v-model="form.walletId" class="input" required><option v-for="w in usable" :key="w.id" :value="w.id">{{ w.name }}</option></select></label>
          <label class="field">Kategori<select v-model="form.categoryId" class="input" required><option :value="null" disabled>Pilih kategori</option><option v-for="c in options" :key="c.id" :value="c.id">{{ c.name }}</option></select></label>
          <label class="field sm:col-span-2">Frekuensi<select v-model="form.frequency" class="input"><option v-for="(l, k) in frequencies" :key="k" :value="k">{{ l }}</option></select></label>
          <label class="field">Tanggal berikutnya<input v-model="form.nextDate" type="date" class="input" required></label>
          <label class="field">Berakhir (opsional)<input v-model="form.endDate" type="date" class="input" :min="form.nextDate"></label>
        </div>
        <label class="field">Catatan (opsional)<input v-model="form.note" class="input" maxlength="500" placeholder="Misalnya sewa kos"></label>
        <label class="flex min-h-11 items-center gap-2 text-sm"><input v-model="form.active" type="checkbox" class="size-4 accent-brand">Aktif</label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
  </div>
</template>
