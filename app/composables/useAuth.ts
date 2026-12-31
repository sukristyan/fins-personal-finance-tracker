import type { LockState, User } from '#shared/types'

export const useUser = () => useState<User | null | undefined>('user', () => undefined)

export async function loadUser() {
  const user = useUser()
  if (user.value !== undefined) return user.value
  const lockRef = useLock()
  try {
    const { lock, ...me } = await useRequestFetch()<User & { lock: LockState }>('/api/auth/me')
    lockRef.value = lock
    user.value = me
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode !== 401) throw e
    user.value = null
  }
  return user.value
}

// Muat ulang penuh saat berganti akun, agar tidak ada data akun lama yang tertinggal di memori.
// Janji yang tidak pernah selesai menjaga tombolnya tetap sibuk sampai halaman berganti.
export function enterApp() {
  window.location.assign('/')
  return new Promise<never>(() => {})
}
export async function signOut() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  window.location.assign('/login')
}
