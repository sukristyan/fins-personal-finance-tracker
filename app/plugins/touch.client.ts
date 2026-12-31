/** Di HP, tekan lama dan cubit tidak memunculkan menu browser atau memperbesar halaman. Kolom isian tetap bisa ditempel. */
export default defineNuxtPlugin(() => {
  const block = (e: Event) => {
    if (!matchMedia('(pointer: coarse)').matches) return
    if (e.type === 'contextmenu' && (e.target as Element).closest('input, textarea, .selectable')) return
    e.preventDefault()
  }
  // gesturestart hanya ada di Safari, yang mengabaikan user-scalable=no saat dibuka sebagai situs biasa.
  for (const type of ['contextmenu', 'dragstart', 'gesturestart']) document.addEventListener(type, block, { passive: false })
})
