<script setup lang="ts">
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import type { Category, FlowType } from '#shared/types'

const { data, status, refresh } = useFetch('/api/categories', { lazy: true })
const groups = computed(() => (['expense', 'income'] as const).map((type) => ({ type, items: data.value?.filter((c) => c.type === type) ?? [] })))
const remove = useRemove()
const { busy, error, run } = useAction()
const open = ref(false)
const editing = ref<Category | null>(null)
const form = reactive({ name: '', type: 'expense' as FlowType, color: '#2a78d6' })
function edit(c: Category | null) {
  editing.value = c
  error.value = ''
  Object.assign(form, { name: c?.name ?? '', type: c?.type ?? 'expense', color: c?.color ?? '#2a78d6' })
  open.value = true
}
const save = () => run(async () => {
  const id = editing.value?.id
  await send(id ? 'PUT' : 'POST', id ? `/api/categories/${id}` : '/api/categories', form)
  open.value = false
  toast('Kategori disimpan')
  await refreshNuxtData()
})
</script>

<template>
  <div>
    <PageHeader title="Kategori"><button class="btn btn-primary" @click="edit(null)"><Plus class="size-4" />Tambah kategori</button></PageHeader>
    <DataState :status="status" :has-data="!!data" @retry="refresh()">
      <div class="grid items-start gap-4 md:grid-cols-2">
        <section v-for="g in groups" :key="g.type" class="card">
          <h2 class="px-4 pt-4 pb-2">{{ txTypes[g.type] }}</h2>
          <ul class="divide-y divide-line">
            <li v-for="c in g.items" :key="c.id" class="flex items-center gap-3 py-1 pr-2 pl-4">
              <span class="size-3 shrink-0 rounded-full" :style="{ background: c.color }" />
              <span class="min-w-0 flex-1 truncate text-sm">{{ c.name }}</span>
              <span class="flex">
                <button class="btn-icon" :aria-label="`Ubah ${c.name}`" @click="edit(c)"><Pencil class="size-4" /></button>
                <button class="btn-icon" :aria-label="`Hapus ${c.name}`" @click="remove(`/api/categories/${c.id}`, c.name, 'Budget untuk kategori ini juga ikut terhapus.')"><Trash2 class="size-4" /></button>
              </span>
            </li>
            <li v-if="!g.items.length" class="px-4 pb-4 text-sm text-muted">Belum ada kategori.</li>
          </ul>
        </section>
      </div>
    </DataState>
    <AppModal v-model:open="open" :title="editing ? 'Ubah kategori' : 'Tambah kategori'">
      <form class="flex flex-col gap-4" method="post" @submit.prevent="save">
        <div v-if="!editing" class="seg" role="group" aria-label="Tipe kategori">
          <button v-for="t in (['expense', 'income'] as const)" :key="t" type="button" :aria-pressed="form.type === t" @click="form.type = t">{{ txTypes[t] }}</button>
        </div>
        <label class="field">Nama<input v-model="form.name" class="input" maxlength="60" required></label>
        <label class="field">Warna<input v-model="form.color" type="color" class="h-11 w-20 rounded-lg border border-line bg-surface p-1"></label>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </form>
    </AppModal>
  </div>
</template>
