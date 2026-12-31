import { formatRupiah, toRupiah } from '#shared/money'

const compactFmt = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })

export const useAmountsHidden = () => useNuxtApp().$amountsHidden
/**
 * Semua nominal di layar lewat sini atau `compact`, supaya tidak ada yang tertinggal saat disembunyikan. `sen` dalam sen.
 * Kecuali di dalam form: saat mengisi, angkanya harus tetap terlihat, jadi di sana pakai `formatRupiah`.
 */
export const rupiah = (sen: number) => (useAmountsHidden().value ? 'Rp ••••••' : formatRupiah(sen))
/** Untuk sumbu grafik. */
export const compact = (sen: number) => (useAmountsHidden().value ? '•••' : compactFmt.format(toRupiah(sen)))
