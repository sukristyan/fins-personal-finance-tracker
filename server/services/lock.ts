import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type RegistrationResponseJSON,
} from '@simplewebauthn/server'
import type { LockState, User } from '#shared/types'
import type { Db } from '../db'
import { AppError } from '../utils/errors'
import { digest } from './auth'

/** Aplikasi yang sedang tampil mengabari server tiap 30 detik; lewat dari ini berarti sudah ditinggalkan. */
export const IDLE_MS = 90_000
const CHALLENGE_MS = 5 * 60_000
const FAILED = 'Face ID tidak berhasil diverifikasi. Coba lagi.'

// Tantangan sekali pakai per sesi. Cukup di memori: kalau server menyala ulang, aplikasi meminta yang baru.
const challenges = new Map<string, { value: string; expires: number }>()
function remember(token: string, value: string) {
  const now = Date.now()
  for (const [k, c] of challenges) if (c.expires <= now) challenges.delete(k)
  challenges.set(digest(token), { value, expires: now + CHALLENGE_MS })
}
function takeChallenge(token: string): string {
  const key = digest(token)
  const c = challenges.get(key)
  challenges.delete(key)
  if (!c || c.expires <= Date.now()) throw new AppError(422, 'Permintaannya sudah kedaluwarsa. Coba lagi.')
  return c.value
}
/** Pustaka verifikasi melempar error untuk jawaban yang rusak maupun palsu; keduanya cukup ditolak. */
async function verified<T extends { verified: boolean }>(check: () => Promise<T>) {
  const result = await check().catch(() => null)
  if (!result?.verified) throw new AppError(422, FAILED)
  return result as T & { verified: true }
}

export function lockState(db: Db, token: string, now = Date.now()): LockState {
  const key = digest(token)
  const lock = db.prepare('SELECT active_at AS activeAt FROM session_locks WHERE token_hash = ?').get(key) as { activeAt: number } | undefined
  if (!lock) return 'off'
  if (now - lock.activeAt > IDLE_MS) return lockNow(db, token)
  // Syarat active_at > 0: permintaan yang sedang berjalan tidak membuka kunci yang baru saja ditutup.
  db.prepare('UPDATE session_locks SET active_at = ? WHERE token_hash = ? AND active_at > 0').run(now, key)
  return 'on'
}
export function lockNow(db: Db, token: string): LockState {
  const { changes } = db.prepare('UPDATE session_locks SET active_at = 0 WHERE token_hash = ?').run(digest(token))
  return changes ? 'locked' : 'off'
}

export async function enableOptions(user: User, token: string, origin: string) {
  const options = await generateRegistrationOptions({
    rpName: 'Fins', rpID: new URL(origin).hostname, userName: user.email, userDisplayName: user.name,
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' },
  })
  remember(token, options.challenge)
  return options
}
/** Menyimpan kunci publik HP ini dan memasang kunci di sesinya. Mengembalikan id kuncinya. */
export async function enableLock(db: Db, user: User, token: string, origin: string, response: unknown): Promise<string> {
  const expectedChallenge = takeChallenge(token)
  const { registrationInfo: { credential } } = await verified(() => verifyRegistrationResponse({
    response: response as RegistrationResponseJSON, expectedChallenge, expectedOrigin: origin, expectedRPID: new URL(origin).hostname, requireUserVerification: true,
  }))
  db.transaction(() => {
    disableLock(db, token)
    db.prepare('INSERT INTO passkeys (credential_id, user_id, public_key, counter) VALUES (?, ?, ?, ?)').run(credential.id, user.id, Buffer.from(credential.publicKey), credential.counter)
    relock(db, token, credential.id)
  })()
  return credential.id
}
/** Kunci sesi ini ikut terhapus bersama kunci publiknya. */
export function disableLock(db: Db, token: string): void {
  db.prepare('DELETE FROM passkeys WHERE credential_id = (SELECT credential_id FROM session_locks WHERE token_hash = ?)').run(digest(token))
}
/** Memasang kunci yang sudah ada ke sesi baru, setelah pemiliknya masuk lagi dengan password di HP yang sama. */
export function relock(db: Db, token: string, credentialId: string | undefined): boolean {
  return db.prepare(`INSERT OR REPLACE INTO session_locks (token_hash, credential_id, active_at)
    SELECT s.token_hash, p.credential_id, ? FROM sessions s JOIN passkeys p ON p.user_id = s.user_id WHERE s.token_hash = ? AND p.credential_id = ?`)
    .run(Date.now(), digest(token), credentialId ?? '').changes > 0
}

const keyOf = (db: Db, token: string) => {
  const key = db.prepare(`SELECT p.credential_id AS id, p.public_key AS publicKey, p.counter FROM session_locks l JOIN passkeys p USING (credential_id) WHERE l.token_hash = ?`)
    .get(digest(token)) as { id: string; publicKey: Buffer; counter: number } | undefined
  if (!key) throw new AppError(422, 'Kunci Face ID tidak aktif di HP ini')
  return key
}
export async function unlockOptions(db: Db, token: string, origin: string) {
  const options = await generateAuthenticationOptions({
    rpID: new URL(origin).hostname, allowCredentials: [{ id: keyOf(db, token).id, transports: ['internal'] }], userVerification: 'required',
  })
  remember(token, options.challenge)
  return options
}
export async function unlock(db: Db, token: string, origin: string, response: unknown): Promise<void> {
  const expectedChallenge = takeChallenge(token)
  const key = keyOf(db, token)
  if ((response as AuthenticationResponseJSON | undefined)?.id !== key.id) throw new AppError(422, FAILED)
  const { authenticationInfo } = await verified(() => verifyAuthenticationResponse({
    response: response as AuthenticationResponseJSON, expectedChallenge, expectedOrigin: origin, expectedRPID: new URL(origin).hostname,
    requireUserVerification: true, credential: { id: key.id, publicKey: new Uint8Array(key.publicKey), counter: key.counter },
  }))
  db.prepare('UPDATE passkeys SET counter = ? WHERE credential_id = ?').run(authenticationInfo.newCounter, key.id)
  db.prepare('UPDATE session_locks SET active_at = ? WHERE token_hash = ?').run(Date.now(), digest(token))
}
