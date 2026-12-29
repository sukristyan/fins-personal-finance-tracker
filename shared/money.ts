export const MAX_AMOUNT = 1_000_000_000_000

const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatRupiah = (n: number) => formatter.format(n)

/** Menerima "1500000", "1.500.000", "Rp 1.500.000", "1.500,00". Bentuk lain ditolak daripada ditebak. */
export function parseRupiah(s: string): number | null {
  const m = /^(?:rp\.?\s*)?(\d+|\d{1,3}(?:\.\d{3})+)(?:,0{1,2})?$/i.exec(s.trim())
  if (!m) return null
  const n = Number(m[1]!.replaceAll('.', ''))
  return Number.isSafeInteger(n) ? n : null
}

/**
 * Membaca isi kolom jumlah yang sedang diketik. Desimal dipisahkan agar "25,5" tidak menjadi 255.
 * Titik hanya dianggap desimal saat menempel, karena "1.500.00" juga muncul ketika menghapus satu digit.
 */
export function readTypedAmount(s: string, pasted = false): { value: number | null; decimals: string } {
  const text = pasted ? s.trim().replace(/\.\d{1,2}$/, '') : s
  const decimals = /,\d{0,2}$/.exec(text)?.[0] ?? ''
  const digits = text.slice(0, text.length - decimals.length).replace(/\D/g, '').slice(0, 13)
  return { value: digits ? Number(digits) : null, decimals: digits ? decimals : '' }
}
