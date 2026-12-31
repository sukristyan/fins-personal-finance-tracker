import { dragIntent, shouldClose, velocity, type Sample } from '#shared/sheet'

/** Sama dengan lebar saat .modal menjadi lembar dari bawah di main.css. */
const isSheet = () => matchMedia('(width < 40rem)').matches

/** Bagian yang sedang tergulir harus kembali ke atas dulu sebelum tarikan turun berarti hal lain. */
export function atScrollTop(target: Element, root: Element = document.body) {
  for (let node: Element | null = target; node && node !== root; node = node.parentElement) if (node.scrollTop > 0) return false
  return true
}

/** Lembar mengikuti jari saat ditarik turun, seperti di aplikasi native. */
export function useSheetDrag(el: Ref<HTMLDialogElement | undefined>, close: () => void) {
  let start: { x: number; y: number; t: number; atTop: boolean } | undefined
  let dragging = false
  let from = 0
  let samples: Sample[] = []

  const place = (y?: number) => {
    const { style } = el.value!
    style.transition = y === undefined ? '' : 'none'
    style.transform = y === undefined ? '' : `translateY(${y}px)`
    if (y === undefined) style.removeProperty('--pulled')
    else style.setProperty('--pulled', String(Math.min(1, y / el.value!.offsetHeight)))
  }
  function reset() {
    if (dragging) place()
    start = undefined
    dragging = false
  }
  function down(e: TouchEvent) {
    reset()
    const target = e.target as Element
    // Penggeser dan pemotong foto memakai gerakan jarinya sendiri.
    if (e.touches.length > 1 || !isSheet() || target === el.value || target.closest('input[type="range"], .touch-none')) return
    const { clientX: x, clientY: y } = e.touches[0]!
    start = { x, y, t: e.timeStamp, atTop: atScrollTop(target, el.value) }
  }
  function move(e: TouchEvent) {
    if (!start) return
    if (e.touches.length > 1) return reset()
    const { clientX: x, clientY: y } = e.touches[0]!
    if (!dragging) {
      const intent = dragIntent(x - start.x, y - start.y, start.atTop)
      if (intent === 'wait') return
      if (intent === 'ignore') {
        start = undefined
        return
      }
      dragging = true
      // Browser menahan gerakan beberapa piksel pertama; lembar mulai dari sini supaya tidak melompat.
      from = y
      samples = [start]
    }
    if (e.cancelable) e.preventDefault()
    samples = [...samples.slice(-20), { y, t: e.timeStamp }]
    place(Math.max(0, y - from))
  }
  function up(e: TouchEvent) {
    const last = samples.at(-1)
    // Jari yang berhenti dulu sebelum diangkat bukan sentakan.
    const done = dragging && start && last && shouldClose(last.y - start.y, velocity([...samples, { y: last.y, t: e.timeStamp }]), el.value!.offsetHeight)
    reset()
    if (done) close()
  }
  /** Mengetuk area gelap di atas lembar. */
  function tap(e: MouseEvent) {
    if (e.target === el.value && isSheet() && e.clientY < el.value!.getBoundingClientRect().top) close()
  }

  onMounted(() => {
    const d = el.value!
    d.addEventListener('touchstart', down, { passive: true })
    d.addEventListener('touchmove', move, { passive: false })
    d.addEventListener('touchend', up)
    d.addEventListener('touchcancel', reset)
    d.addEventListener('click', tap)
  })
}
