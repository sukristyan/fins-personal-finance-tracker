<script setup lang="ts">
const state = useConfirmState()
</script>

<template>
  <AppModal :open="!!state" :title="state?.title ?? ''" @update:open="(v: boolean) => { if (!v && state) answerConfirm(false) }">
    <p class="text-sm text-muted">{{ state?.text }}</p>
    <div class="mt-6 flex justify-end gap-2">
      <button type="button" class="btn" autofocus @click="answerConfirm(false)">Batal</button>
      <button type="button" class="btn btn-danger" @click="answerConfirm(true)">{{ state?.action }}</button>
    </div>
  </AppModal>
</template>
