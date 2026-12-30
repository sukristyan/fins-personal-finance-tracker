<script setup lang="ts">
import { ChevronLeft, ChevronRight, Download, Plus, SlidersHorizontal } from 'lucide-vue-next'

const route = useRoute()
const search = ref('')
const filter = reactive({ q: '', type: '', walletId: String(route.query.walletId ?? ''), categoryId: '', from: '', to: '' })
const page = ref(1)
const perPage = 20
let timer: ReturnType<typeof setTimeout>
watch(search, (v) => { clearTimeout(timer); timer = setTimeout(() => { filter.q = v }, 300) })
onBeforeUnmount(() => clearTimeout(timer))
watch(filter, () => { page.value = 1 }, { flush: 'sync' })

const query = computed(() => Object.fromEntries(Object.entries(filter).filter(([, v]) => v)))
const listQuery = computed(() => ({ ...query.value, page: page.value, perPage }))
const { data, status, refresh } = useFetch('/api/transactions', { ...instant('/api/transactions', () => listQuery.value), query: listQuery })
const { data: wallets } = useFetch('/api/wallets', instant('/api/wallets'))
const { data: categories } = useFetch('/api/categories', instant('/api/categories'))
const last = useLatest(data)
const pages = computed(() => Math.max(1, Math.ceil((last.value?.total ?? 0) / perPage)))
watch(pages, (n) => { if (page.value > n) page.value = n })
const filtered = computed(() => Object.keys(query.value).length > 0)
const more = ref(false)
const active = computed(() => Object.keys(query.value).filter((k) => k !== 'q').length)
const exportUrl = computed(() => `/api/export?${new URLSearchParams(query.value)}`)
function reset() {
  search.value = ''
  Object.assign(filter, { q: '', type: '', walletId: '', categoryId: '', from: '', to: '' })
}
</script>

<template>
  <div>
    <PageHeader title="Transaksi">
      <a class="btn" :href="exportUrl" download><Download class="size-4" />Ekspor CSV</a>
      <button class="btn btn-primary max-md:hidden" @click="openTransaction()"><Plus class="size-4" />Catat</button>
    </PageHeader>
    <div class="mb-3 flex gap-2">
      <label class="field flex-1"><span class="sr-only">Cari</span><input v-model="search" type="search" class="input" placeholder="Cari catatan atau kategori"></label>
      <button type="button" class="btn sm:hidden" :aria-expanded="more" aria-controls="filter" @click="more = !more"><SlidersHorizontal class="size-4" />Filter<span v-if="active" class="badge bg-brand text-brand-ink">{{ active }}</span></button>
    </div>
    <div id="filter" class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-6 xl:grid-cols-12" :class="{ 'max-sm:hidden': !more }">
      <label class="field sm:col-span-2"><span class="text-xs text-muted">Tipe</span><select v-model="filter.type" class="input"><option value="">Semua</option><option v-for="(l, k) in txTypes" :key="k" :value="k">{{ l }}</option></select></label>
      <label class="field sm:col-span-2"><span class="text-xs text-muted">Dompet</span><select v-model="filter.walletId" class="input"><option value="">Semua</option><option v-for="w in wallets" :key="w.id" :value="String(w.id)">{{ w.name }}</option></select></label>
      <label class="field col-span-2"><span class="text-xs text-muted">Kategori</span><select v-model="filter.categoryId" class="input"><option value="">Semua</option><option v-for="c in categories" :key="c.id" :value="String(c.id)">{{ c.name }}</option></select></label>
      <label class="field max-[22.5rem]:col-span-2 sm:col-span-3"><span class="text-xs text-muted">Dari</span><input v-model="filter.from" type="date" class="input" :max="filter.to || undefined"></label>
      <label class="field max-[22.5rem]:col-span-2 sm:col-span-3"><span class="text-xs text-muted">Sampai</span><input v-model="filter.to" type="date" class="input" :min="filter.from || undefined"></label>
    </div>
    <DataState skeleton="list"
      :status="status" :has-data="!!last" :empty="!last?.total"
      :empty-title="filtered ? 'Tidak ada yang cocok' : 'Belum ada transaksi'"
      :empty-text="filtered ? 'Ubah atau hapus filter untuk melihat transaksi lain.' : 'Catat pemasukan, pengeluaran, atau transfer pertamamu.'" @retry="refresh()"
    >
      <template #action><button v-if="filtered" class="btn" @click="reset">Hapus filter</button><button v-else class="btn" @click="openTransaction()">Catat transaksi</button></template>
      <div class="card overflow-hidden transition-opacity" :class="{ 'opacity-60': status === 'pending' }"><TransactionList :items="last!.items" /></div>
      <div class="mt-3 flex items-center justify-between text-sm text-muted">
        <span>{{ last!.total.toLocaleString('id-ID') }} transaksi</span>
        <div v-if="pages > 1" class="flex items-center gap-1">
          <button class="btn-icon" aria-label="Halaman sebelumnya" :disabled="page <= 1" @click="page--"><ChevronLeft class="size-5" /></button>
          <span class="tabular-nums">{{ page }} / {{ pages }}</span>
          <button class="btn-icon" aria-label="Halaman berikutnya" :disabled="page >= pages" @click="page++"><ChevronRight class="size-5" /></button>
        </div>
      </div>
    </DataState>
  </div>
</template>
