import type { LockState } from '#shared/types'

export const useLock = () => useState<LockState>('lock', () => 'off')

/** Kunci Face ID hanya ditawarkan di iPhone. Baru diketahui setelah halaman hidup, karena server tidak tahu jenis HP-nya. */
export function useIphone() {
  const iphone = ref(false)
  onMounted(() => { iphone.value = /iPhone/.test(navigator.userAgent) })
  return iphone
}
export const canUseFaceId = async () =>
  typeof PublicKeyCredential !== 'undefined' && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false)

/** Pembatalan dari lembar Face ID bukan kesalahan server, jadi pesannya sendiri. */
const asked = <T>(ask: Promise<T>) =>
  ask.catch(() => { throw createError({ statusCode: 422, data: { message: 'Face ID dibatalkan atau tidak dikenali. Coba lagi.' } }) })

export async function enableLock() {
  const lock = useLock()
  const { startRegistration } = await import('@simplewebauthn/browser')
  const optionsJSON = await send<Parameters<typeof startRegistration>[0]['optionsJSON']>('POST', '/api/auth/lock/options')
  await send('PUT', '/api/auth/lock', await asked(startRegistration({ optionsJSON })))
  lock.value = 'on'
}
export async function disableLock() {
  const lock = useLock()
  await send('DELETE', '/api/auth/lock')
  lock.value = 'off'
}
export async function unlock() {
  const lock = useLock()
  const { startAuthentication } = await import('@simplewebauthn/browser')
  const optionsJSON = await send<Parameters<typeof startAuthentication>[0]['optionsJSON']>('POST', '/api/auth/lock/unlock-options')
  await send('POST', '/api/auth/lock/unlock', await asked(startAuthentication({ optionsJSON })))
  lock.value = 'on'
}
