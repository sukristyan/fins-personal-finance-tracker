<script setup lang="ts">
import { Trash2 } from 'lucide-vue-next'

defineProps<{ busy: boolean; error: string; label?: string; removeLabel?: string }>()
defineEmits<{ cancel: []; remove: [] }>()
</script>

<template>
  <div class="mt-1">
    <p v-if="error" role="alert" class="alert mb-3">{{ error }}</p>
    <div class="flex flex-wrap items-center gap-2">
      <button v-if="removeLabel" type="button" class="btn btn-quiet-danger max-sm:order-last max-sm:w-full sm:mr-auto sm:-ml-3" :disabled="busy" @click="$emit('remove')"><Trash2 class="size-4" />{{ removeLabel }}</button>
      <button type="button" class="btn max-sm:flex-1 sm:ml-auto" :class="{ 'sm:ml-0!': removeLabel }" @click="$emit('cancel')">Batal</button>
      <button type="submit" class="btn btn-primary max-sm:flex-1 sm:min-w-24" :disabled="busy" :aria-busy="busy">{{ label ?? 'Simpan' }}</button>
    </div>
  </div>
</template>
