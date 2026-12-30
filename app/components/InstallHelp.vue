<script setup lang="ts">
const open = useInstallHelp()
const ios = ref(false)
onMounted(() => {
  // iPad mengaku sebagai Mac, tapi punya layar sentuh.
  ios.value = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
})
const steps = computed(() => ios.value
  ? ['Buka Fins di Safari.', 'Ketuk tombol Bagikan (kotak dengan panah ke atas).', 'Pilih Tambah ke Layar Utama, lalu Tambah.']
  : ['Buka menu browser (tiga titik atau garis di pojok).', 'Pilih Pasang aplikasi, Instal, atau Tambahkan ke layar utama.', 'Kalau tidak ada, buka Fins lewat Chrome atau Edge.'])
</script>

<template>
  <AppModal v-model:open="open" title="Pasang Fins">
    <ol class="flex flex-col gap-3 text-sm">
      <li v-for="(s, i) in steps" :key="s" class="flex items-start gap-3"><span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold" aria-hidden="true">{{ i + 1 }}</span><span class="pt-0.5">{{ s }}</span></li>
    </ol>
    <button type="button" class="btn btn-primary mt-5 w-full" @click="open = false">Mengerti</button>
  </AppModal>
</template>
