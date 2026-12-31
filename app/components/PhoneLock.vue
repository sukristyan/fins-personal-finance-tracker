<script setup lang="ts">
import { ScanFace } from 'lucide-vue-next'

const lock = useLock()
const iphone = useIphone()
const ready = ref<boolean>()
onMounted(async () => { ready.value = await canUseFaceId() })
const { busy, error, run } = useAction()
const change = () => run(async () => {
  const on = lock.value === 'off'
  await (on ? enableLock() : disableLock())
  toast(on ? 'Fins sekarang dikunci dengan Face ID' : 'Kunci Face ID dimatikan')
})
</script>

<template>
  <section v-if="iphone || lock !== 'off'" class="card flex flex-col gap-4 p-5">
    <div>
      <h2>Kunci Face ID</h2>
      <p class="mt-1 text-sm text-muted">Fins meminta Face ID atau kode iPhone saat dibuka lagi setelah ditinggal lebih dari 1 menit. Hanya berlaku di iPhone ini.</p>
    </div>
    <p v-if="lock === 'off' && ready === false" class="text-sm text-muted">Belum bisa dipakai di sini. Pastikan Face ID atau kode iPhone sudah diatur, Rantai Kunci iCloud menyala, dan Fins dibuka lewat HTTPS.</p>
    <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
    <button type="button" class="btn self-start" :class="{ 'btn-primary': lock === 'off' }" :disabled="busy || (lock === 'off' && !ready)" :aria-busy="busy" @click="change"><ScanFace class="size-4.5" />{{ lock === 'off' ? 'Aktifkan Face ID' : 'Matikan kunci' }}</button>
  </section>
</template>
