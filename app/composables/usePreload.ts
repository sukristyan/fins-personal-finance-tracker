import { todayJakarta } from '#shared/dates'

type Query = Record<string, unknown>
// Hanya di browser: di server, Map ini akan terbagi antar pengguna.
const cache = new Map<string, unknown>()
const keyOf = (url: string, query: Query = {}) =>
  `${url}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)]).sort())}`

/** Dipanggil setiap kali ada data yang berubah, supaya angka lama tidak sempat tampil. */
export const clearPreloaded = () => cache.clear()
export const preloaded = <T>(url: string, query?: Query) => (import.meta.client ? cache.get(keyOf(url, query)) as T | undefined : undefined)

/** Opsi useFetch: tampilkan dulu data terakhir yang diketahui sambil memuat yang baru. */
export function instant(url: string, query: () => Query = () => ({})) {
  const options = {
    lazy: true as const,
    default: () => preloaded(url, query()),
    onResponse({ response, options }: { response: { ok: boolean; _data?: unknown }; options: { query?: Query } }) {
      if (import.meta.client && response.ok) cache.set(keyOf(url, options.query), response._data)
    },
  }
  // Tipe sederhana, supaya useFetch tetap mengenali bentuk datanya dari URL.
  return options as { lazy: true; default: () => undefined }
}

const pages: Record<string, () => [string, Query?][]> = {
  '/': () => [['/api/dashboard']],
  '/transaksi': () => [['/api/transactions', { page: 1, perPage: 20 }], ['/api/wallets'], ['/api/categories']],
  '/dompet': () => [['/api/wallets']],
  '/budget': () => [['/api/budgets', { month: todayJakarta().slice(0, 7) }], ['/api/categories']],
  '/target': () => [['/api/goals']],
  '/investasi': () => [['/api/investments']],
  '/utang': () => [['/api/debts']],
  '/berulang': () => [['/api/recurring'], ['/api/wallets'], ['/api/categories']],
  '/notifikasi': () => [['/api/notifications']],
  '/kategori': () => [['/api/categories']],
}
const loading = new Set<string>()
export async function preloadUrl(url: string, query?: Query) {
  const key = keyOf(url, query)
  if (cache.has(key) || loading.has(key)) return
  loading.add(key)
  try {
    cache.set(key, await $fetch<unknown>(url as string, { query }))
  } catch {
    // Halamannya sendiri yang akan memuat ulang dan menampilkan kesalahannya.
  } finally {
    loading.delete(key)
  }
}
/** Memuat data halaman lebih awal, saat menunya disorot atau disentuh. */
export const preloadPage = (path: string) => { for (const [url, query] of pages[path]?.() ?? []) preloadUrl(url, query) }
