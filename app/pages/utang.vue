<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Debt, Entry } from '#shared/types'

const kinds = { debt: 'Utang saya', receivable: 'Piutang' } as const
const { data, status, refresh } = useFetch('/api/debts', { lazy: true })
const kind = ref<Debt['kind']>('debt')
const shown = computed(() => data.value?.filter((d) => d.kind === kind.value) ?? [])
const outstanding = (k: Debt['kind']) => data.value?.filter((d) => d.kind === k).reduce((s, d) => s + d.remaining, 0) ?? 0
const today = todayJakarta()
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Debt | null>(null)
const form = reactive({ kind: 'debt' as Debt['kind'], person: '', amount: null as number | null, dueDate: '', note: '' })
function edit(d: Debt | null) {
  editing.value = d
  error.value = ''
  Object.assign(form, { kind: d?.kind ?? kind.value, person: d?.person ?? '', amount: d?.amount ?? null, dueDate: d?.dueDate ?? '', note: d?.note ?? '' })
  open.value = true
}
const save = () => run(async () => {
  const id = editing.value?.id
  await send(id ? 'PUT' : 'POST', id ? `/api/debts/${id}` : '/api/debts', { ...form, dueDate: form.dueDate || null })
  open.value = false
  kind.value = form.kind
  toast('Catatan disimpan')
  await refreshNuxtData()
})

const payOpen = ref(false)
const debt = ref<Debt | null>(null)
const payments = ref<Entry[]>([])
const pay = reactive({ amount: null as number | null, date: '' })
async function openPay(d: Debt) {
  debt.value = d
  error.value = ''
  payments.value = []
  Object.assign(pay, { amount: d.remaining || null, date: today })
  payOpen.value = true
  try { payments.value = await $fetch<Entry[]>(`/api/debts/${d.id}/payments`) } catch (e) { error.value = errorMessage(e) }
}
async function removePayment(e: Entry) {
  const url = `/api/debts/${debt.value!.id}/payments/${e.id}`
  payOpen.value = false
  await remove(url, 'pembayaran ini', `${formatRupiah(e.amount)} akan kembali menjadi sisa utang.`)
}
const savePay = () => run(async () => {
  await send('POST', `/api/debts/${debt.value!.id}/payments`, pay)
  payOpen.value = false
  toast('Pembayaran dicatat')
  await refreshNuxtData()
})
</script>

<template>
  <div>
    <PageHeader title="Utang & piutang" text="Pembayaran di sini adalah catatan terpisah dan tidak mengubah saldo dompet."><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah catatan</button></PageHeader>
    <div class="seg mb-4 max-w-md" role="group" aria-label="Jenis"><button v-for="(l, k) in kinds" :key="k" :aria-pressed="kind === k" @click="kind = k">{{ l }}</button></div>
    <DataState
      :status="status" :has-data="!!data" :empty="!shown.length" :empty-title="kind === 'debt' ? 'Tidak ada utang' : 'Tidak ada piutang'"
      :empty-text="kind === 'debt' ? 'Catat uang yang kamu pinjam dari orang lain di sini.' : 'Catat uang yang dipinjam orang lain darimu di sini.'" @retry="refresh()"
    >
      <p class="mb-3 text-sm text-muted">{{ kind === 'debt' ? 'Sisa yang harus dibayar' : 'Sisa yang akan diterima' }}: <strong class="text-ink">{{ formatRupiah(outstanding(kind)) }}</strong></p>
      <ul class="grid gap-4 md:grid-cols-2">
        <li v-for="d in shown" :key="d.id" class="card p-4">
          <div class="flex items-center">
            <h2 class="min-w-0 flex-1 truncate">{{ d.person }}</h2>
            <span v-if="d.settled" class="badge bg-brand-soft text-ink">Lunas</span>
            <span v-else-if="d.dueDate && d.dueDate < today" class="badge bg-danger-soft text-danger">Lewat jatuh tempo</span>
            <button class="btn-icon -my-2" :aria-label="`Ubah catatan ${d.person}`" @click="edit(d)"><Pencil class="size-4" /></button>
            <button class="btn-icon -my-2" :aria-label="`Hapus catatan ${d.person}`" @click="remove(`/api/debts/${d.id}`, `catatan ${d.person}`, 'Riwayat pembayarannya ikut terhapus.')"><Trash2 class="size-4" /></button>
          </div>
          <p class="mt-2 text-xl font-bold">{{ formatRupiah(d.remaining) }}</p>
          <p class="text-xs text-muted">sisa dari {{ formatRupiah(d.amount) }}<template v-if="d.dueDate"> · jatuh tempo {{ formatDate(d.dueDate) }}</template></p>
          <p v-if="d.note" class="mt-2 text-sm break-words">{{ d.note }}</p>
          <ProgressBar class="my-3" :percent="Math.floor((d.paid * 100) / d.amount)" :label="`Terbayar untuk ${d.person}`" />
          <button class="btn w-full" @click="openPay(d)">{{ d.settled ? 'Lihat riwayat' : 'Catat pembayaran' }}</button>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah catatan' : 'Tambah catatan'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <div class="seg" role="group" aria-label="Jenis"><button v-for="(l, k) in kinds" :key="k" type="button" :aria-pressed="form.kind === k" @click="form.kind = k">{{ l }}</button></div>
        <label class="field">{{ form.kind === 'debt' ? 'Pinjam dari' : 'Dipinjam oleh' }}<input v-model="form.person" class="input" maxlength="80" required></label>
        <label class="field">Jumlah<MoneyInput v-model="form.amount" /></label>
        <label class="field">Jatuh tempo (opsional)<input v-model="form.dueDate" type="date" class="input"></label>
        <label class="field">Catatan (opsional)<input v-model="form.note" class="input" maxlength="500"></label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
    <AppModal v-model:open="payOpen" :title="debt?.person ?? ''">
      <form v-if="!debt?.settled" class="flex flex-col gap-4" method="post" @submit.prevent="savePay">
        <label class="field">Jumlah pembayaran<MoneyInput v-model="pay.amount" /><span class="text-xs font-normal text-muted">Sisa {{ formatRupiah(debt?.remaining ?? 0) }}</span></label>
        <label class="field">Tanggal<input v-model="pay.date" type="date" class="input" required></label>
        <FormActions :busy="busy" :error="error" @cancel="payOpen = false" />
      </form>
      <EntryList title="Riwayat pembayaran" :entries="payments" @remove="removePayment" />
    </AppModal>
  </div>
</template>
