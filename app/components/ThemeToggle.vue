<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'

const { theme } = useTheme()
function toggle() {
  const dark = theme.value === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : theme.value === 'dark'
  theme.value = dark ? 'light' : 'dark'
}
</script>

<template>
  <button type="button" class="btn-icon" aria-label="Ganti tema" title="Ganti tema" @click="toggle">
    <Moon class="theme-icon size-5 night:hidden" /><Sun class="theme-icon hidden size-5 night:block" />
  </button>
</template>
