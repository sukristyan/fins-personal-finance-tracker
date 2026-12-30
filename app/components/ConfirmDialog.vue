<script setup lang="ts">
const state = useConfirmState()
// Teksnya tetap tampil selama animasi tutup.
const shown = useLatest(state)
</script>

<template>
  <AppModal :open="!!state" :title="shown?.title ?? ''" @update:open="(v: boolean) => { if (!v && state) answerConfirm(false) }">
    <p class="text-sm text-muted">{{ shown?.text }}</p>
    <div class="mt-6 flex justify-end gap-2">
      <button type="button" class="btn max-sm:flex-1" autofocus @click="answerConfirm(false)">Batal</button>
      <button type="button" class="btn btn-danger max-sm:flex-1" @click="answerConfirm(true)">{{ shown?.action }}</button>
    </div>
  </AppModal>
</template>
