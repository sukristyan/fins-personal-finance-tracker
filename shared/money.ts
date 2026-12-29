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
