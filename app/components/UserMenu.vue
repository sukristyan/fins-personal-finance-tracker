<script setup lang="ts">
import { Camera, ChevronDown, LogOut, Settings, Smartphone } from 'lucide-vue-next'

const user = useUser()
const editing = useAvatarEditor()
const menu = ref<HTMLElement>()
const open = ref(false)
const id = useId()
const close = () => menu.value?.hidePopover()
const leave = () => signOut().catch((e) => toast(errorMessage(e), true))
</script>

<template>
  <div v-if="user">
    <button type="button" class="-mr-2 flex min-h-11 items-center gap-2 rounded-lg p-1 pr-2 text-sm font-semibold transition duration-150 hover:bg-sunken active:scale-[0.97]" :popovertarget="id" :aria-label="`Menu akun ${user.name}`">
      <UserAvatar :user="user" class="size-9 text-sm" />
      <span class="max-w-40 truncate max-sm:hidden">{{ user.name }}</span>
      <ChevronDown class="size-4 text-muted transition-transform duration-200" :class="{ 'rotate-180': open }" />
    </button>
    <div :id="id" ref="menu" popover class="menu" @toggle="open = ($event as ToggleEvent).newState === 'open'">
      <div class="mb-1.5 flex items-center gap-3 border-b border-line px-3 pt-2 pb-3">
        <UserAvatar :user="user" class="size-10" />
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold">{{ user.name }}</p>
          <p class="truncate text-xs text-muted">{{ user.email }}</p>
        </div>
      </div>
      <button type="button" class="menu-item" @click="close(); editing = true"><Camera class="size-4.5 text-muted" />Ganti foto</button>
      <button type="button" class="browser-only menu-item" @click="close(); installApp()"><Smartphone class="size-4.5 text-muted" />Pasang aplikasi</button>
      <NuxtLink to="/pengaturan" class="menu-item" @click="close"><Settings class="size-4.5 text-muted" />Pengaturan</NuxtLink>
      <button type="button" class="menu-item text-danger" @click="close(); leave()"><LogOut class="size-4.5" />Keluar</button>
    </div>
  </div>
</template>
