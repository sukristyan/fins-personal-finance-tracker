<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Masuk' })
const form = reactive({ email: '', password: '' })
const { busy, error, run } = useAction()
const submit = () => run(async () => { await send('POST', '/api/auth/login', form); enterApp() })
</script>

<template>
  <div>
    <h1>Masuk</h1>
    <form class="mt-6 flex flex-col gap-4" method="post" @submit.prevent="submit">
      <label class="field">Email<input v-model="form.email" class="input" type="email" autocomplete="email" required></label>
      <label class="field">Password<input v-model="form.password" class="input" type="password" autocomplete="current-password" required></label>
      <p v-if="error" role="alert" class="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{{ error }}</p>
      <button class="btn btn-primary" :disabled="busy">{{ busy ? 'Memproses…' : 'Masuk' }}</button>
    </form>
    <p class="mt-6 text-sm text-muted">Belum punya akun? <NuxtLink to="/register" class="link">Daftar</NuxtLink></p>
  </div>
</template>
