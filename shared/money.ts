/**
 * Semua jumlah uang di database, API, dan komponen adalah bilangan bulat dalam SEN (Rp1 = 100),
 * supaya penjumlahan tidak pernah meleset. Rupiah berdesimal hanya muncul di tampilan, CSV, dan MCP.
 */
export const MAX_AMOUNT = 100_000_000_000_000

const whole = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const exact = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 2 })

export const toRupiah = (sen: number) => sen / 100
export const toSen = (rupiah: number) => Math.round(rupiah * 100)
export const formatRupiah = (sen: number) => (sen % 100 ? exact : whole).format(toRupiah(sen))
/** Seperti formatRupiah, tanpa "Rp". */
export const formatAmount = (sen: number) => toRupiah(sen).toLocaleString('id-ID', { minimumFractionDigits: sen % 100 ? 2 : 0 })

const join = (int: string, dec: string) => Number(int) * 100 + Number(dec.padEnd(2, '0'))

/** Menerima "1500000", "1.500.000", "Rp 1.500.000,50", "1500000.50". Bentuk lain ditolak daripada ditebak. */
export function parseRupiah(s: string): number | null {
  const text = s.trim().replace(/^rp\.?\s*/i, '')
  const m = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(text) ?? /^(\d+)\.(\d{1,2})$/.exec(text)
  if (!m) return null
  const n = join(m[1]!.replaceAll('.', ''), m[2] ?? '')
  return Number.isSafeInteger(n) ? n : null
}

/**
 * Membaca isi kolom jumlah yang sedang diketik: nilainya dalam sen, dan teks yang sudah dirapikan.
 * Titik hanya dianggap desimal saat menempel, karena "1.500.00" juga muncul ketika menghapus satu digit.
 */
export function readTypedAmount(s: string, pasted = false): { value: number | null; text: string } {
  const at = pasted ? s.search(/[.,]\d{1,2}\s*$/) : s.indexOf(',')
  const int = (at < 0 ? s : s.slice(0, at)).replace(/\D/g, '').slice(0, 13)
  if (!int) return { value: null, text: '' }
  const dec = at < 0 ? '' : s.slice(at).replace(/\D/g, '').slice(0, 2)
  return { value: join(int, dec), text: Number(int).toLocaleString('id-ID') + (at < 0 ? '' : `,${dec}`) }
}
