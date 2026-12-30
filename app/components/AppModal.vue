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
  if (!now) timer = setTimeout(() => { leaving.value = false }, 220)
}, { flush: 'sync' })
watch(open, sync, { flush: 'post' })
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <dialog ref="el" :aria-labelledby="titleId" class="modal" @close="open = false">
    <template v-if="open || leaving">
      <header class="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface py-3 pr-3 pl-5">
        <h2 :id="titleId" class="min-w-0 truncate text-lg">{{ title }}</h2>
        <button type="button" class="btn-icon" aria-label="Tutup" @click="open = false"><X class="size-5" /></button>
      </header>
      <div class="px-5 pb-5"><slot /></div>
    </template>
  </dialog>
</template>
