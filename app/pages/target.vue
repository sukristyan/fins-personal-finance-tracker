<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Entry, Goal } from '#shared/types'

const { data, status, refresh } = useFetch('/api/goals', instant('/api/goals'))
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Goal | null>(null)
const form = reactive({ name: '', targetAmount: null as number | null, deadline: '' })
function edit(g: Goal | null) {
  editing.value = g
  error.value = ''
  Object.assign(form, { name: g?.name ?? '', targetAmount: g?.targetAmount ?? null, deadline: g?.deadline ?? '' })
  open.value = true
}
const save = () => run(async () => {
  const id = editing.value?.id
  await send(id ? 'PUT' : 'POST', id ? `/api/goals/${id}` : '/api/goals', { ...form, deadline: form.deadline || null })
  open.value = false
  toast('Target disimpan')
  await refreshNuxtData()
})

const entryOpen = ref(false)
const goal = ref<Goal | null>(null)
const entries = ref<Entry[] | null>(null)
const entry = reactive({ out: false, amount: null as number | null, date: '' })
async function openEntries(g: Goal) {
  goal.value = g
  error.value = ''
  entries.value = null
  Object.assign(entry, { out: false, amount: null, date: todayJakarta() })
  entryOpen.value = true
  try { entries.value = await $fetch<Entry[]>(`/api/goals/${g.id}/entries`) } catch (e) { entries.value = []; error.value = errorMessage(e) }
}
async function removeEntry(e: Entry) {
  const url = `/api/goals/${goal.value!.id}/entries/${e.id}`
  entryOpen.value = false
  await remove(url, 'catatan ini', `Setoran atau penarikan ${formatRupiah(e.amount)} akan dihapus dari target.`)
}
const saveEntry = () => run(async () => {
  await send('POST', `/api/goals/${goal.value!.id}/entries`, { amount: entry.out && entry.amount ? -entry.amount : entry.amount, date: entry.date })
  entryOpen.value = false
  toast(entry.out ? 'Penarikan dicatat' : 'Setoran dicatat')
  await refreshNuxtData()
})
</script>

<template>
  <div>
    <PageHeader title="Target tabungan" text="Setoran di sini adalah catatan terpisah dan tidak mengubah saldo dompet."><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah target</button></PageHeader>
    <DataState :status="status" :has-data="!!data" :empty="!data?.length" empty-title="Belum ada target" empty-text="Buat target untuk sesuatu yang ingin kamu capai, lalu catat setorannya sedikit demi sedikit." @retry="refresh()">
      <ul class="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
        <li v-for="g in data" :key="g.id" class="card p-4">
          <div class="flex items-center">
            <h2 class="min-w-0 flex-1 truncate">{{ g.name }}</h2>
            <button class="btn-icon -my-2" :aria-label="`Ubah ${g.name}`" @click="edit(g)"><Pencil class="size-4" /></button>
            <button class="btn-icon btn-icon-danger -my-2" :aria-label="`Hapus ${g.name}`" @click="remove(`/api/goals/${g.id}`, g.name, 'Riwayat setorannya ikut terhapus.')"><Trash2 class="size-4" /></button>
          </div>
          <p class="mt-2 text-xl font-bold">{{ formatRupiah(g.saved) }}</p>
          <p class="flex justify-between gap-3 text-xs text-muted"><span>dari {{ formatRupiah(g.targetAmount) }}<template v-if="g.deadline"> · sebelum {{ formatDate(g.deadline) }}</template></span><span class="font-semibold text-ink">{{ g.percent >= 100 ? 'Tercapai' : `${g.percent}%` }}</span></p>
          <ProgressBar class="my-3" :percent="g.percent" :label="`Kemajuan ${g.name}`" />
          <button class="btn w-full" @click="openEntries(g)">Setor atau tarik</button>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah target' : 'Tambah target'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <label class="field">Nama<input v-model="form.name" class="input" maxlength="80" required placeholder="Misalnya dana darurat"></label>
        <label class="field">Jumlah target<MoneyInput v-model="form.targetAmount" /></label>
        <label class="field">Tenggat (opsional)<input v-model="form.deadline" type="date" class="input"></label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
    <AppModal v-model:open="entryOpen" :title="goal?.name ?? ''">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="saveEntry">
        <SegTabs v-model="entry.out" :options="[[false, 'Setor'], [true, 'Tarik']]" label="Jenis catatan" />
        <label class="field">Jumlah<MoneyInput v-model="entry.amount" /></label>
        <label class="field">Tanggal<input v-model="entry.date" type="date" class="input" required></label>
        <FormActions :busy="busy" :error="error" @cancel="entryOpen = false" />
      </form>
      <EntryList title="Riwayat" :entries="entries" @remove="removeEntry" />
    </AppModal>
  </div>
</template>
