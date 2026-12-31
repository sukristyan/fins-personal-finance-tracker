<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
import { dragIntent, pullOffset, PULL_TRIGGER } from '#shared/sheet'

const offset = ref(0)
const pulling = ref(false)
const busy = ref(false)
let start: { x: number; y: number } | undefined
let from = 0

function down(e: TouchEvent) {
  start = undefined
  const target = e.target as Element
  // Hanya di HP dan tablet, dari paling atas halaman. Lembar dan dialog punya gerakannya sendiri.
  if (busy.value || e.touches.length > 1 || scrollY > 0 || !matchMedia('(pointer: coarse) and (width < 64rem)').matches || target.closest('dialog') || !atScrollTop(target)) return
  start = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY }
}
function move(e: TouchEvent) {
  if (!start) return
  if (e.touches.length > 1) return cancel()
  const { clientX: x, clientY: y } = e.touches[0]!
  if (!pulling.value) {
    const intent = dragIntent(x - start.x, y - start.y, true)
    if (intent === 'ignore') start = undefined
    if (intent !== 'drag') return
    pulling.value = true
    from = y
  }
  if (e.cancelable) e.preventDefault()
  offset.value = pullOffset(y - from)
}
function cancel() {
  start = undefined
  pulling.value = false
  offset.value = 0
}
async function up() {
  const go = pulling.value && offset.value >= PULL_TRIGGER
  cancel()
  if (!go) return
  busy.value = true
  offset.value = PULL_TRIGGER
  // Putarannya tampil sebentar walau datanya cepat datang, supaya terlihat ada yang terjadi.
  const shown = new Promise((resolve) => setTimeout(resolve, 500))
  try {
    // Dicek dulu: refresh yang gagal akan mengosongkan data yang sedang tampil.
    await $fetch('/api/health', { timeout: 8000, retry: 0, cache: 'no-store' })
    clearPreloaded()
    await refreshNuxtData()
  } catch {
    toast('Gagal memuat ulang. Cek koneksi internetmu.', true)
  }
  await shown
  busy.value = false
  offset.value = 0
}

const root = ref<HTMLElement>()
onMounted(() => {
  const el = root.value!
  el.addEventListener('touchstart', down, { passive: true })
  el.addEventListener('touchmove', move, { passive: false })
  el.addEventListener('touchend', up)
  el.addEventListener('touchcancel', cancel)
})
</script>

<template>
  <div ref="root">
    <div class="pointer-events-none fixed inset-x-0 top-[calc(1rem+var(--top))] z-20 flex justify-center lg:hidden" role="status">
      <span
        data-pull class="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-brand shadow-md" :class="pulling ? '' : 'transition duration-250 ease-out'"
        :style="{ transform: `translateY(${offset}px)`, visibility: offset ? 'visible' : 'hidden' }"
      >
        <RefreshCw class="size-5" :class="{ 'animate-spin': busy }" :style="busy ? undefined : { transform: `rotate(${offset * 4}deg)`, opacity: Math.min(1, offset / PULL_TRIGGER) }" />
        <span v-if="busy" class="sr-only">Memuat ulang data</span>
      </span>
    </div>
    <slot />
  </div>
</template>
