<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

const hidden = useAmountsHidden()
const label = computed(() => (hidden.value ? 'Tampilkan nominal' : 'Sembunyikan nominal'))
</script>

<template>
  <button type="button" class="btn-icon -my-3" :aria-label="label" :title="label" @click="hidden = !hidden"><component :is="hidden ? EyeOff : Eye" class="size-5" /></button>
</template>
