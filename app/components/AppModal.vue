<script setup lang="ts">
import { X } from 'lucide-vue-next'

defineProps<{ title: string }>()
const open = defineModel<boolean>('open', { required: true })
const el = ref<HTMLDialogElement>()
const titleId = useId()
// Isinya tetap ada sampai animasi tutup selesai.
const leaving = ref(false)
let timer: ReturnType<typeof setTimeout>
const sync = () => {
  if (open.value && !el.value?.open) el.value?.showModal()
  if (!open.value && el.value?.open) el.value.close()
}
onMounted(sync)
watch(open, (now) => {
  clearTimeout(timer)
  leaving.value = !now
  if (!now) timer = setTimeout(() => { leaving.value = false }, 320)
}, { flush: 'sync' })
watch(open, sync, { flush: 'post' })
onBeforeUnmount(() => clearTimeout(timer))

// Menarik lembar gampang terjadi tanpa sengaja, jadi isian yang sudah diubah ditanyakan dulu.
let changed = false
watch(open, () => { changed = false }, { flush: 'sync' })
useSheetDrag(el, async () => {
  if (changed && !(await askConfirm({ title: 'Buang isian ini?', text: 'Yang sudah kamu isi belum disimpan.', action: 'Buang' }))) return
  open.value = false
})
</script>

<template>
  <dialog ref="el" :aria-labelledby="titleId" class="modal" @close="open = false" @input="changed = true" @change="changed = true">
    <template v-if="open || leaving">
      <header class="modal-head">
        <h2 :id="titleId" class="min-w-0 truncate text-lg">{{ title }}</h2>
        <button type="button" class="btn-icon" aria-label="Tutup" @click="open = false"><X class="size-5" /></button>
      </header>
      <div class="modal-body"><slot /></div>
    </template>
  </dialog>
</template>
