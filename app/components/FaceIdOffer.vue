<script setup lang="ts">
import { ScanFace } from 'lucide-vue-next'

const SEEN = 'fins_faceid_offer'
const lock = useLock()
const open = ref(false)
onMounted(async () => {
  if (lock.value !== 'off' || !/iPhone/.test(navigator.userAgent) || localStorage.getItem(SEEN)) return
  open.value = await canUseFaceId()
})
const done = () => { localStorage.setItem(SEEN, '1'); open.value = false }
const { busy, error, run } = useAction()
const enable = () => run(async () => {
  await enableLock()
  done()
  toast('Fins sekarang dikunci dengan Face ID')
})
</script>

<template>
  <section v-if="open" class="card mb-4 p-5">
    <h2 class="flex items-center gap-2"><ScanFace class="size-5 text-brand" />Kunci Fins dengan Face ID?</h2>
    <p class="mt-1 text-sm text-muted">Orang lain yang memegang iPhone kamu tidak bisa melihat keuanganmu. Bisa diubah di Pengaturan.</p>
    <p v-if="error" role="alert" class="mt-2 text-sm text-danger">{{ error }}</p>
    <div class="mt-4 flex gap-2">
      <button type="button" class="btn btn-primary" :disabled="busy" :aria-busy="busy" @click="enable">Aktifkan</button>
      <button type="button" class="btn" @click="done">Nanti saja</button>
    </div>
  </section>
</template>
