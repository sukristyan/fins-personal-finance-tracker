<script setup lang="ts">
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { formatMonth, shiftMonth, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import type { Budget } from '#shared/types'

const month = ref(todayJakarta().slice(0, 7))
const { data, status, refresh } = useFetch('/api/budgets', { ...instant('/api/budgets', () => ({ month: month.value })), query: { month } })
const { data: categories } = useFetch('/api/categories', instant('/api/categories'))
const free = computed(() => categories.value?.filter((c) => c.type === 'expense' && !data.value?.some((b) => b.categoryId === c.id)) ?? [])
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Budget | null>(null)
const form = reactive({ categoryId: null as number | null, amount: null as number | null })
function edit(b: Budget | null) {
  editing.value = b
  error.value = ''
  Object.assign(form, { categoryId: b?.categoryId ?? null, amount: b?.amount ?? null })
  open.value = true
}
const save = () => run(async () => {
  await send('PUT', '/api/budgets', { ...form, month: month.value })
  open.value = false
  toast('Budget disimpan')
  await refreshNuxtData()
})
const badge = { ok: ['Aman', 'bg-brand-soft text-ink'], warning: ['Hampir habis', 'bg-warn-soft text-warn'], over: ['Lewat batas', 'bg-danger-soft text-danger'] } as const
</script>

<template>
  <div>
    <PageHeader title="Budget bulanan"><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah budget</button></PageHeader>
    <div class="mb-4 flex items-center gap-1">
      <button class="btn-icon" aria-label="Bulan sebelumnya" @click="month = shiftMonth(month, -1)"><ChevronLeft class="size-5" /></button>
      <span class="min-w-36 text-center text-sm font-semibold" aria-live="polite">{{ formatMonth(month) }}</span>
      <button class="btn-icon" aria-label="Bulan berikutnya" @click="month = shiftMonth(month, 1)"><ChevronRight class="size-5" /></button>
    </div>
    <DataState :status="status" :has-data="!!data" :empty="!data?.length" empty-title="Belum ada budget bulan ini" empty-text="Tetapkan batas pengeluaran per kategori. Kamu akan diberi tahu saat pemakaian mencapai 80%." @retry="refresh()">
      <ul class="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
        <li v-for="b in data" :key="b.id" class="card p-4">
          <div class="flex items-center gap-2">
            <h2 class="min-w-0 flex-1 truncate text-sm">{{ b.categoryName }}</h2>
            <span class="badge" :class="badge[b.status][1]">{{ badge[b.status][0] }}</span>
            <button class="btn-icon -my-2" :aria-label="`Ubah budget ${b.categoryName}`" @click="edit(b)"><Pencil class="size-4" /></button>
            <button class="btn-icon btn-icon-danger -my-2 -ml-2" :aria-label="`Hapus budget ${b.categoryName}`" @click="remove(`/api/budgets/${b.id}`, `budget ${b.categoryName}`)"><Trash2 class="size-4" /></button>
          </div>
          <ProgressBar class="my-3" :percent="b.percent" :tone="b.status" :label="`Pemakaian ${b.categoryName}`" />
          <p class="flex flex-wrap justify-between gap-x-3 text-xs text-muted tabular-nums">
            <span>{{ formatRupiah(b.spent) }} dari {{ formatRupiah(b.amount) }}</span>
            <span>{{ b.status === 'over' ? `Lewat ${formatRupiah(b.spent - b.amount)}` : `Sisa ${formatRupiah(b.amount - b.spent)}` }} ({{ b.percent }}%)</span>
          </p>
        </li>
      </ul>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? `Ubah budget ${editing.categoryName}` : `Budget ${formatMonth(month)}`">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <label v-if="!editing" class="field">Kategori
          <select v-model="form.categoryId" class="input" required><option :value="null" disabled>Pilih kategori</option><option v-for="c in free" :key="c.id" :value="c.id">{{ c.name }}</option></select>
        </label>
        <label class="field">Batas pengeluaran<MoneyInput v-model="form.amount" /></label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
  </div>
</template>
