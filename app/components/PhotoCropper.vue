<script setup lang="ts">
import { ZoomIn, ZoomOut } from 'lucide-vue-next'
import { cropSize, MAX_ZOOM, pan, zoomTo, type Crop } from '#shared/avatar'

const props = defineProps<{ photo: HTMLImageElement }>()
const crop = defineModel<Crop>({ required: true })
const frame = ref<HTMLElement>()
const size = computed(() => ({ width: props.photo.naturalWidth, height: props.photo.naturalHeight }))
const place = computed(() => {
  const side = cropSize(size.value, crop.value)
  const percent = (n: number) => `${(n / side) * 100}%`
  return { width: percent(size.value.width), height: percent(size.value.height), left: percent(side / 2 - crop.value.x), top: percent(side / 2 - crop.value.y) }
})

// Satu jari menggeser, dua jari memperbesar.
const fingers = new Map<number, { x: number; y: number }>()
function spread() {
  const [a, b] = [...fingers.values()]
  return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) } : a && { ...a, gap: 0 }
}
const fromCentre = (x: number, y: number) => {
  const box = frame.value!.getBoundingClientRect()
  return [(x - box.left) / box.width - 0.5, (y - box.top) / box.height - 0.5] as const
}
function down(e: PointerEvent) {
  frame.value!.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
}
function move(e: PointerEvent) {
  const before = fingers.has(e.pointerId) && spread()
  if (!before) return
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  const now = spread()!
  const width = frame.value!.clientWidth
  const moved = pan(size.value, crop.value, (now.x - before.x) / width, (now.y - before.y) / width)
  crop.value = before.gap && now.gap ? zoomTo(size.value, moved, moved.zoom * (now.gap / before.gap), ...fromCentre(now.x, now.y)) : moved
}
const up = (e: PointerEvent) => { fingers.delete(e.pointerId) }
const wheel = (e: WheelEvent) => {
  crop.value = zoomTo(size.value, crop.value, crop.value.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), ...fromCentre(e.clientX, e.clientY))
}
const steps: Record<string, [number, number]> = { ArrowLeft: [0.04, 0], ArrowRight: [-0.04, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }
function key(e: KeyboardEvent) {
  const step = steps[e.key]
  if (!step) return
  e.preventDefault()
  crop.value = pan(size.value, crop.value, ...step)
}
</script>

<template>
  <div>
    <div
      ref="frame" tabindex="0" role="group" aria-label="Posisi foto. Geser dengan tombol panah."
      class="relative mx-auto aspect-square w-full max-w-72 cursor-grab touch-none overflow-hidden rounded-xl bg-white select-none active:cursor-grabbing"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @wheel.prevent="wheel" @keydown="key"
    >
      <img :src="photo.src" alt="" draggable="false" class="pointer-events-none absolute max-w-none" :style="place">
      <span class="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_100vmax_rgb(0_0_0/0.55)]" />
    </div>
    <div class="mx-auto mt-3 flex max-w-72 items-center gap-3 text-muted">
      <ZoomOut class="size-4.5 shrink-0" />
      <input type="range" class="range" aria-label="Perbesar foto" min="1" :max="MAX_ZOOM" step="0.01" :value="crop.zoom" @input="crop = zoomTo(size, crop, Number(($event.target as HTMLInputElement).value))">
      <ZoomIn class="size-4.5 shrink-0" />
    </div>
  </div>
</template>
