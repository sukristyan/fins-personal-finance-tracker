<script setup lang="ts">
import { X } from 'lucide-vue-next'

defineProps<{ title: string }>()
const open = defineModel<boolean>('open', { required: true })
const el = ref<HTMLDialogElement>()
const titleId = useId()
const sync = () => {
  if (open.value && !el.value?.open) el.value?.showModal()
  if (!open.value && el.value?.open) el.value.close()
}
onMounted(sync)
watch(open, sync, { flush: 'post' })
</script>

<template>
  <dialog
    ref="el" :aria-labelledby="titleId"
    class="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl bg-surface text-ink"
    @close="open = false"
  >
    <template v-if="open">
      <header class="flex items-center justify-between gap-4 py-3 pr-3 pl-5">
        <h2 :id="titleId" class="text-lg">{{ title }}</h2>
        <button type="button" class="btn-icon" aria-label="Tutup" @click="open = false"><X class="size-5" /></button>
      </header>
      <div class="px-5 pb-5"><slot /></div>
    </template>
  </dialog>
</template>
