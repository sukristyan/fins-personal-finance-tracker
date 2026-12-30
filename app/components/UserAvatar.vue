<script setup lang="ts">
import { initials } from '#shared/avatar'
import type { User } from '#shared/types'

const props = defineProps<{ user: User }>()
const broken = ref(false)
watch(() => props.user.avatar, () => { broken.value = false })
</script>

<template>
  <span class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft font-bold select-none" aria-hidden="true">
    <img v-if="user.avatar && !broken" :src="user.avatar" alt="" class="size-full object-cover" @error="broken = true">
    <template v-else>{{ initials(user.name) }}</template>
  </span>
</template>
