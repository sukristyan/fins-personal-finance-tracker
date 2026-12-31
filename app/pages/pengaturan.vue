<script setup lang="ts">
import { Camera } from 'lucide-vue-next'
import type { User } from '#shared/types'

const user = useUser()
const editAvatar = () => { useAvatarEditor().value = true }
const { theme } = useTheme()
const themes = { system: 'Ikuti sistem', light: 'Terang', dark: 'Gelap' } as const
const profile = reactive({ name: user.value?.name ?? '', email: user.value?.email ?? '' })
const p = useAction()
const saveProfile = () => p.run(async () => {
  user.value = await send<User>('PUT', '/api/auth/profile', profile)
  toast('Profil disimpan')
})
const password = reactive({ current: '', next: '' })
const w = useAction()
const savePassword = () => w.run(async () => {
  await send('PUT', '/api/auth/password', password)
  Object.assign(password, { current: '', next: '' })
  toast('Password diganti. Perangkat lain sudah dikeluarkan.')
})
const { error: profileError, busy: profileBusy } = p
const { error: passwordError, busy: passwordBusy } = w
</script>

<template>
  <div class="max-w-xl">
    <PageHeader title="Pengaturan" />
    <div class="flex flex-col gap-4">
      <section class="card p-5">
        <h2 class="mb-3">Tampilan</h2>
        <SegTabs v-model="theme" :options="toOptions(themes)" label="Tema" />
      </section>
      <form class="card flex flex-col gap-4 p-5" method="post" @submit.prevent="saveProfile">
        <h2>Profil</h2>
        <div class="flex items-center gap-4">
          <UserAvatar v-if="user" :user="user" class="size-16 text-xl" />
          <button type="button" class="btn" @click="editAvatar"><Camera class="size-4" />Ganti foto</button>
        </div>
        <label class="field">Nama<input v-model="profile.name" class="input" autocomplete="name" maxlength="80" required></label>
        <label class="field">Email<input v-model="profile.email" class="input" type="email" autocomplete="email" required></label>
        <p v-if="profileError" role="alert" class="text-sm text-danger">{{ profileError }}</p>
        <button class="btn btn-primary self-start" :disabled="profileBusy" :aria-busy="profileBusy">Simpan profil</button>
      </form>
      <form class="card flex flex-col gap-4 p-5" method="post" @submit.prevent="savePassword">
        <h2>Ganti password</h2>
        <label class="field">Password saat ini<input v-model="password.current" class="input" type="password" autocomplete="current-password" required></label>
        <label class="field">Password baru<input v-model="password.next" class="input" type="password" autocomplete="new-password" minlength="8" required><span class="text-xs font-normal text-muted">Minimal 8 karakter. Perangkat lain akan dikeluarkan.</span></label>
        <p v-if="passwordError" role="alert" class="text-sm text-danger">{{ passwordError }}</p>
        <button class="btn btn-primary self-start" :disabled="passwordBusy" :aria-busy="passwordBusy">Ganti password</button>
      </form>
      <PhoneLock />
      <PhoneShortcuts />
      <AgentAccess />
    </div>
  </div>
</template>
