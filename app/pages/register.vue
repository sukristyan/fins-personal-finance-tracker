<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Daftar' })
const form = reactive({ name: '', email: '', password: '' })
const { busy, error, run } = useAction()
const submit = () => run(async () => { await send('POST', '/api/auth/register', form); enterApp() })
</script>

<template>
  <div>
    <h1>Buat akun</h1>
    <form class="mt-6 flex flex-col gap-4" method="post" @submit.prevent="submit">
      <label class="field">Nama<input v-model="form.name" class="input" autocomplete="name" maxlength="80" required></label>
      <label class="field">Email<input v-model="form.email" class="input" type="email" autocomplete="email" required></label>
      <label class="field">Password
        <input v-model="form.password" class="input" type="password" autocomplete="new-password" minlength="8" required>
        <span class="text-xs font-normal text-muted">Minimal 8 karakter</span>
      </label>
      <p v-if="error" role="alert" class="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
      <button class="btn btn-primary" :disabled="busy">{{ busy ? 'Memproses…' : 'Daftar' }}</button>
    </form>
    <p class="mt-6 text-sm text-muted">Sudah punya akun? <NuxtLink to="/login" class="link">Masuk</NuxtLink></p>
  </div>
</template>
