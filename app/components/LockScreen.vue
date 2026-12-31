<script setup lang="ts">
import { ScanFace } from 'lucide-vue-next'

// Ditinggal sebentar (membalas pesan, menyalin nomor) tidak perlu Face ID lagi. Server punya batasnya sendiri, sedikit lebih lama.
const GRACE_MS = 60_000
const PING_MS = 30_000

const lock = useLock()
const el = ref<HTMLDialogElement>()
const covered = ref(false)
const shown = computed(() => covered.value || lock.value === 'locked')
const { busy, error, run } = useAction()
let leftAt = 0
let asking = false
let ping: ReturnType<typeof setInterval>

// Dialog modal berada di atas segalanya, termasuk lembar yang sedang terbuka, jadi isian di bawahnya tidak hilang.
const sync = () => {
  if (shown.value && !el.value?.open) el.value?.showModal()
  if (!shown.value && el.value?.open) el.value.close()
}
watch(shown, sync, { flush: 'post' })

const open = (auto = false) => run(async () => {
  try {
    await unlock()
    clearPreloaded()
    await refreshNuxtData()
  } catch (e) {
    // Face ID yang muncul sendiri boleh diabaikan; tombolnya tetap ada.
    if (!auto) throw e
  }
})
function visibility() {
  if (document.hidden) {
    leftAt = Date.now()
    // Lembar Face ID bisa ikut dihitung sebagai meninggalkan aplikasi; membatalkannya tidak boleh langsung memunculkannya lagi.
    asking = busy.value
    // Isi layar tidak ikut terlihat di daftar aplikasi.
    covered.value = true
    return
  }
  if (lock.value === 'on' && Date.now() - leftAt > GRACE_MS) {
    lock.value = 'locked'
    $fetch('/api/auth/lock', { method: 'POST' }).catch(() => {})
  }
  covered.value = false
  if (lock.value === 'locked' && !asking) open(true)
}
const beat = () => {
  if (lock.value === 'on' && !document.hidden) $fetch<{ lock: typeof lock.value }>('/api/auth/me').then((me) => { lock.value = me.lock }).catch(() => {})
}
onMounted(() => {
  sync()
  document.addEventListener('visibilitychange', visibility)
  ping = setInterval(beat, PING_MS)
  if (lock.value === 'locked' && !document.hidden) open(true)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibility)
  clearInterval(ping)
})
const leave = () => signOut().catch((e) => { error.value = errorMessage(e) })
</script>

<template>
  <dialog ref="el" class="lock" aria-labelledby="lock-title" @cancel.prevent @close="sync">
    <img src="/favicon.svg" alt="" class="size-16">
    <h1 id="lock-title" class="mt-4">Fins{{ lock === 'locked' ? ' terkunci' : '' }}</h1>
    <template v-if="lock === 'locked'">
      <button type="button" class="btn btn-primary mt-8 w-full max-w-xs" :disabled="busy" :aria-busy="busy" @click="open()"><ScanFace class="size-5" />Buka dengan Face ID</button>
      <button type="button" class="btn mt-2 w-full max-w-xs border-transparent! bg-transparent!" @click="leave">Keluar dan pakai password</button>
      <p role="alert" class="mt-3 min-h-10 text-center text-sm text-danger">{{ error }}</p>
    </template>
  </dialog>
</template>
