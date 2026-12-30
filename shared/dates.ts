export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

const pad = (n: number) => String(n).padStart(2, '0')
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
const parts = (date: string) => date.split('-').map(Number) as [number, number, number]

const jakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' })

export function todayJakarta(now = new Date()): string {
  const p = Object.fromEntries(jakarta.formatToParts(now).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

export const hourJakarta = (now = new Date()) => (now.getUTCHours() + 7) % 24
export function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = parts(s)
  return y >= 1900 && y < 3000 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m)
}

export function monthRange(ym: string): { from: string; to: string } {
  const [y, m] = ym.split('-').map(Number) as [number, number]
  return { from: `${ym}-01`, to: `${ym}-${pad(daysInMonth(y, m))}` }
}

export function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split('-').map(Number) as [number, number]
  const i = y * 12 + (m - 1) + by
  return `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`
}

/** anchorDay menjaga jadwal tanggal 31 kembali ke 31 setelah melewati bulan pendek. */
export function addPeriod(date: string, freq: Frequency, anchorDay: number): string {
  if (freq === 'daily' || freq === 'weekly') {
    return addDays(date, freq === 'daily' ? 1 : 7)
  }
  const ym = shiftMonth(date.slice(0, 7), freq === 'monthly' ? 1 : 12)
  const [ny, nm] = ym.split('-').map(Number) as [number, number]
  return `${ym}-${pad(Math.min(anchorDay, daysInMonth(ny, nm)))}`
}

const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const monthFmt = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })
export const formatDate = (date: string) => dateFmt.format(new Date(`${date}T00:00:00Z`))
export const formatMonth = (ym: string) => monthFmt.format(new Date(`${ym}-01T00:00:00Z`))
