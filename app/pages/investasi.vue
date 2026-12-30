<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Investment, InvestmentEntry } from '#shared/types'

const { data, status, refresh } = useFetch('/api/investments', { lazy: true })
const sum = (key: 'value' | 'gain') => data.value?.reduce((s, i) => s + i[key], 0) ?? 0
const signed = (n: number) => `${n > 0 ? '+' : ''}${formatRupiah(n)}`
const tone = (n: number) => (n > 0 ? 'text-brand' : n < 0 ? 'text-danger' : 'text-muted')
const percent = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('id-ID')}%`
const platforms = computed(() => [...new Set(data.value?.map((i) => i.platform))])
const remove = useRemove()
const { busy, error, run } = useAction()

const open = ref(false)
const editing = ref<Investment | null>(null)
const form = reactive({ name: '', platform: '', kind: 'savings' as Investment['kind'], note: '', capital: null as number | null, value: null as number | null })
function edit(i: Investment | null) {
  editing.value = i
  error.value = ''
  Object.assign(form, { name: i?.name ?? '', platform: i?.platform ?? '', kind: i?.kind ?? 'savings', note: i?.note ?? '', capital: null, value: null })
  open.value = true
}
const save = () => run(async () => {
  const id = editing.value?.id
  await send(id ? 'PUT' : 'POST', id ? `/api/investments/${id}` : '/api/investments', form)
  open.value = false
  toast('Investasi disimpan')
  await refreshNuxtData()
})

const entryTypes = { value: 'Nilai terkini', deposit: 'Setor', withdraw: 'Tarik' } as const
const entryOpen = ref(false)
const current = ref<Investment | null>(null)
const entries = ref<InvestmentEntry[]>([])
const entry = reactive({ type: 'value' as InvestmentEntry['type'], amount: null as number | null, date: '' })
async function openEntries(i: Investment) {
  current.value = i
  error.value = ''
  entries.value = []
  Object.assign(entry, { type: 'value', amount: null, date: todayJakarta() })
  entryOpen.value = true
  try { entries.value = await $fetch<InvestmentEntry[]>(`/api/investments/${i.id}/entries`) } catch (e) { error.value = errorMessage(e) }
}
const saveEntry = () => run(async () => {
  await send('POST', `/api/investments/${current.value!.id}/entries`, entry)
  entryOpen.value = false
  toast({ value: 'Nilai diperbarui', deposit: 'Setoran dicatat', withdraw: 'Penarikan dicatat' }[entry.type])
  await refreshNuxtData()
})
async function removeEntry(e: InvestmentEntry) {
  const url = `/api/investments/${current.value!.id}/entries/${e.id}`
  entryOpen.value = false
  await remove(url, 'catatan ini', `${entryTypes[e.type]} ${formatRupiah(e.amount)} akan dihapus dari riwayat.`)
}
</script>

<template>
  <div>
    <PageHeader title="Tabungan & investasi" text="Dicatat terpisah: tidak masuk daftar dompet dan tidak mengubah saldonya."><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah investasi</button></PageHeader>
    <DataState :status="status" :has-data="!!data" :empty="!data?.length" empty-title="Belum ada tabungan atau investasi" empty-text="Tambahkan yang kamu punya di tiap aplikasi, lalu perbarui nilainya kapan saja." @retry="refresh()">
      <p class="mb-3 text-sm text-muted">Total nilai: <strong class="text-ink">{{ formatRupiah(sum('value')) }}</strong> · Untung/rugi: <strong :class="tone(sum('gain'))">{{ signed(sum('gain')) }}</strong></p>
      <ul class="grid gap-4 md:grid-cols-2">
        <li v-for="i in data" :key="i.id" class="card flex flex-col p-4">
          <div class="flex items-center">
            <h2 class="min-w-0 flex-1 truncate">{{ i.name }}</h2>
            <button class="btn-icon -my-2" :aria-label="`Ubah ${i.name}`" @click="edit(i)"><Pencil class="size-4" /></button>
            <button class="btn-icon -my-2" :aria-label="`Hapus ${i.name}`" @click="remove(`/api/investments/${i.id}`, i.name, 'Riwayat setoran dan nilainya ikut terhapus.')"><Trash2 class="size-4" /></button>
          </div>
          <p class="truncate text-xs text-muted">{{ i.platform }} · {{ investmentKinds[i.kind] }}</p>
          <p class="mt-2 text-xl font-bold">{{ formatRupiah(i.value) }}</p>
          <p class="text-sm font-semibold" :class="tone(i.gain)">{{ signed(i.gain) }} ({{ percent(i.gainPercent) }})</p>
          <p class="mt-1 text-xs text-muted">Disetor {{ formatRupiah(i.deposited) }}<template v-if="i.withdrawn"> · ditarik {{ formatRupiah(i.withdrawn) }}</template><template v-if="i.valuedAt"> · nilai per {{ formatDate(i.valuedAt) }}</template></p>
          <p v-if="i.note" class="mt-2 text-sm break-words">{{ i.note }}</p>
          <div class="mt-auto pt-3"><button class="btn w-full" @click="openEntries(i)">Perbarui</button></div>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah investasi' : 'Tambah investasi'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <label class="field">Aplikasi atau tempat<input v-model="form.platform" class="input" maxlength="60" required list="platforms" placeholder="Misalnya Bibit"></label>
        <datalist id="platforms"><option v-for="p in platforms" :key="p" :value="p" /></datalist>
        <label class="field">Nama<input v-model="form.name" class="input" maxlength="80" required placeholder="Misalnya reksa dana pasar uang"></label>
        <label class="field">Jenis<select v-model="form.kind" class="input"><option v-for="(l, k) in investmentKinds" :key="k" :value="k">{{ l }}</option></select></label>
        <template v-if="!editing">
          <label class="field">Total yang sudah disetor (opsional)<MoneyInput v-model="form.capital" /></label>
          <label class="field">Nilai sekarang (opsional)<MoneyInput v-model="form.value" /><span class="text-xs font-normal text-muted">Selisih keduanya dihitung sebagai untung atau rugi.</span></label>
        </template>
        <label class="field">Catatan (opsional)<input v-model="form.note" class="input" maxlength="500"></label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
    <AppModal v-model:open="entryOpen" :title="current?.name ?? ''">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="saveEntry">
        <div class="seg" role="group" aria-label="Jenis catatan"><button v-for="(l, k) in entryTypes" :key="k" type="button" :aria-pressed="entry.type === k" @click="entry.type = k">{{ l }}</button></div>
        <label class="field">{{ entry.type === 'value' ? 'Nilai di aplikasi' : 'Jumlah' }}<MoneyInput v-model="entry.amount" /><span class="text-xs font-normal text-muted">Nilai tercatat {{ formatRupiah(current?.value ?? 0) }}</span></label>
        <label class="field">Tanggal<input v-model="entry.date" type="date" class="input" :max="todayJakarta()" required></label>
        <FormActions :busy="busy" :error="error" @cancel="entryOpen = false" />
      </form>
      <EntryList title="Riwayat" :entries="entries" :label="(e) => entryTypes[(e as InvestmentEntry).type]" @remove="removeEntry($event as InvestmentEntry)" />
    </AppModal>
  </div>
</template>
