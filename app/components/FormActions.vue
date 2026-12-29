<script setup lang="ts">
defineProps<{ busy: boolean; error: string; label?: string }>()
defineEmits<{ cancel: [] }>()
</script>

<template>
  <div>
    <p v-if="error" role="alert" class="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
    <div class="flex justify-end gap-2">
      <button type="button" class="btn" @click="$emit('cancel')">Batal</button>
      <button type="submit" class="btn btn-primary" :disabled="busy">{{ busy ? 'Menyimpan…' : (label ?? 'Simpan') }}</button>
    </div>
  </div>
</template>
