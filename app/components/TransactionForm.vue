<script setup lang="ts">
import { todayJakarta } from '#shared/dates'
import type { Category, TxType, Wallet } from '#shared/types'

const modal = useTransactionModal()
const wallets = ref<Wallet[]>([])
const categories = ref<Category[]>([])
const { busy, error, run } = useAction()
const remove = useRemove()
const form = reactive({
  type: 'expense' as TxType, amount: null as number | null, date: '', note: '',
  walletId: null as number | null, toWalletId: null as number | null, categoryId: null as number | null,
})
const item = computed(() => modal.value.item)
const usable = computed(() => wallets.value.filter((w) => !w.archived || w.id === item.value?.walletId || w.id === item.value?.toWalletId))
const options = computed(() => categories.value.filter((c) => c.type === form.type))

watch(() => modal.value.open, async (open) => {
  if (!open) return
  const t = item.value
  error.value = ''
  Object.assign(form, {
    type: t?.type ?? 'expense', amount: t?.amount ?? null, date: t?.date ?? todayJakarta(), note: t?.note ?? '',
    walletId: t?.walletId ?? null, toWalletId: t?.toWalletId ?? null, categoryId: t?.categoryId ?? null,
  })
  try {
    [wallets.value, categories.value] = await Promise.all([$fetch<Wallet[]>('/api/wallets'), $fetch<Category[]>('/api/categories')])
    form.walletId ??= usable.value[0]?.id ?? null
  } catch (e) {
    error.value = errorMessage(e)
  }
})
function setType(type: TxType) {
  form.type = type
  form.categoryId = null
}
const save = () => run(async () => {
  const { type, amount, date, note, walletId, toWalletId, categoryId } = form
  const body = { type, amount, date, note, walletId, ...(type === 'transfer' ? { toWalletId } : { categoryId }) }
  const editing = item.value
  await send(editing ? 'PUT' : 'POST', editing ? `/api/transactions/${editing.id}` : '/api/transactions', body)
  modal.value = { open: false, item: null }
  toast(editing ? 'Transaksi diperbarui' : 'Transaksi dicatat')
  await refreshNuxtData()
})
async function destroy() {
  const id = item.value!.id
  modal.value = { open: false, item: null }
  await remove(`/api/transactions/${id}`, 'transaksi ini', 'Saldo dompet akan ikut menyesuaikan.')
}
</script>

<template>
  <AppModal v-model:open="modal.open" :title="item ? 'Ubah transaksi' : 'Catat transaksi'">
    <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
      <div class="seg" role="group" aria-label="Tipe transaksi">
        <button v-for="(label, key) in txTypes" :key="key" type="button" :aria-pressed="form.type === key" @click="setType(key)">{{ label }}</button>
      </div>
      <label class="field">Jumlah<MoneyInput v-model="form.amount" /></label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="field">{{ form.type === 'transfer' ? 'Dari dompet' : 'Dompet' }}
          <select v-model="form.walletId" class="input" required>
            <option v-for="w in usable" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </label>
        <label v-if="form.type === 'transfer'" class="field">Ke dompet
          <select v-model="form.toWalletId" class="input" required>
            <option :value="null" disabled>Pilih dompet</option>
            <option v-for="w in usable.filter((x) => x.id !== form.walletId)" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </label>
        <label v-else class="field">Kategori
          <select v-model="form.categoryId" class="input" required>
            <option :value="null" disabled>Pilih kategori</option>
            <option v-for="c in options" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
      </div>
      <label class="field">Tanggal<input v-model="form.date" class="input" type="date" required></label>
      <label class="field">Catatan (opsional)<input v-model="form.note" class="input" maxlength="500"></label>
      <FormActions :busy="busy" :error="error" @cancel="modal.open = false" />
      <button v-if="item" type="button" class="self-start text-sm font-semibold text-danger hover:underline" @click="destroy">Hapus transaksi</button>
    </form>
  </AppModal>
</template>
