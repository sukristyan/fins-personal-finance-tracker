<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const missing = computed(() => props.error.statusCode === 404)
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 p-6">
    <h1>{{ missing ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan' }}</h1>
    <p class="text-muted">{{ missing ? 'Alamat yang kamu buka tidak ada.' : 'Coba muat ulang halaman ini.' }}</p>
    <button class="btn btn-primary" @click="clearError({ redirect: '/' })">Kembali ke dashboard</button>
  </main>
</template>
