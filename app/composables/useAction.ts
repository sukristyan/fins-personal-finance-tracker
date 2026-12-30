export function errorMessage(e: unknown): string {
  const err = e as { statusCode?: number; data?: { message?: string } }
  if (err.statusCode && err.statusCode < 500 && err.data?.message) return err.data.message
  return err.statusCode ? 'Terjadi kesalahan di server. Coba lagi.' : 'Tidak bisa terhubung ke server. Periksa koneksimu.'
}

type Method = 'POST' | 'PUT' | 'DELETE'
export const send = <T = unknown>(method: Method, url: string, body?: object) =>
  ($fetch(url as string, { method, body }) as Promise<T>).finally(clearPreloaded)

/** Menjalankan aksi simpan: status sibuk, pesan error, dan mencegah klik ganda. */
export function useAction() {
  const busy = ref(false)
  const error = ref('')
  async function run(fn: () => Promise<unknown>) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      await fn()
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      busy.value = false
    }
  }
  return { busy, error, run }
}
