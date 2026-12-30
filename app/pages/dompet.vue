<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatRupiah } from '#shared/money'
import type { Wallet } from '#shared/types'

const { data, status, refresh } = useFetch('/api/wallets', instant('/api/wallets'))
const total = computed(() => data.value?.reduce((s, w) => s + w.balance, 0) ?? 0)
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Wallet | null>(null)
const form = reactive({ name: '', type: 'bank' as Wallet['type'], initialBalance: 0 as number | null, archived: false })
function edit(w: Wallet | null) {
  editing.value = w
  error.value = ''
  Object.assign(form, { name: w?.name ?? '', type: w?.type ?? 'bank', initialBalance: w?.initialBalance ?? 0, archived: w?.archived ?? false })
  open.value = true
}
const save = () => run(async () => {
  const id = editing.value?.id
  await send(id ? 'PUT' : 'POST', id ? `/api/wallets/${id}` : '/api/wallets', { ...form, initialBalance: form.initialBalance ?? 0 })
  open.value = false
  toast('Dompet disimpan')
  await refreshNuxtData()
})
</script>

<template>
  <div>
    <PageHeader title="Dompet" :text="data ? `Total saldo ${formatRupiah(total)}` : undefined"><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah dompet</button></PageHeader>
    <DataState skeleton="list" :status="status" :has-data="!!data" :empty="!data?.length" empty-title="Belum ada dompet" empty-text="Tambahkan tempat kamu menyimpan uang, misalnya tunai atau rekening bank." @retry="refresh()">
      <ul class="card divide-y divide-line overflow-hidden">
        <li v-for="w in data" :key="w.id" class="flex items-center gap-1 py-2 pr-2 pl-4 transition-colors hover:bg-sunken/60">
          <div class="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
            <NuxtLink :to="{ path: '/transaksi', query: { walletId: w.id } }" class="min-w-0 rounded-md py-1 sm:flex-1">
              <span class="flex items-center gap-2"><span class="truncate text-sm font-semibold">{{ w.name }}</span><span v-if="w.archived" class="badge bg-sunken text-muted">Diarsipkan</span></span>
              <span class="text-xs text-muted">{{ walletTypes[w.type] }}</span>
            </NuxtLink>
            <span class="text-sm font-semibold wrap-anywhere tabular-nums max-sm:pb-1 sm:mr-1">{{ formatRupiah(w.balance) }}</span>
          </div>
          <button class="btn-icon" :aria-label="`Ubah ${w.name}`" @click="edit(w)"><Pencil class="size-4" /></button>
          <button class="btn-icon btn-icon-danger" :aria-label="`Hapus ${w.name}`" @click="remove(`/api/wallets/${w.id}`, w.name)"><Trash2 class="size-4" /></button>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah dompet' : 'Tambah dompet'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <label class="field">Nama<input v-model="form.name" class="input" maxlength="60" required placeholder="Misalnya BCA"></label>
        <label class="field">Jenis<select v-model="form.type" class="input"><option v-for="(l, k) in walletTypes" :key="k" :value="k">{{ l }}</option></select></label>
        <label class="field">Saldo awal<MoneyInput v-model="form.initialBalance" signed /><span class="text-xs font-normal text-muted">Saldo sebelum transaksi pertama dicatat di sini.</span></label>
        <label v-if="editing" class="flex min-h-11 items-center gap-2 text-sm"><input v-model="form.archived" type="checkbox" class="size-4 accent-brand">Arsipkan (tidak muncul saat mencatat transaksi)</label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
  </div>
</template>
