import { expect, test } from 'vitest'
import { getSessionUser, login, logout } from '../../server/services/auth'
import { disableLock, enableLock, enableOptions, IDLE_MS, lockNow, lockState, relock, unlock, unlockOptions } from '../../server/services/lock'
import { softAuthenticator } from './authenticator'
import { setup } from './helpers'

const origin = 'https://fins.test'
const signIn = (db: ReturnType<typeof setup>['db'], email = 'a@x.id') => login(db, { email, password: 'rahasia123' })
async function locked() {
  const s = setup()
  const { user, token } = signIn(s.db)
  const phone = softAuthenticator(origin)
  await enableLock(s.db, user, token, origin, phone.create((await enableOptions(user, token, origin)).challenge))
  return { ...s, user, token, phone }
}

test('a session is never locked until the owner turns the lock on', () => {
  const { db } = setup()
  const { token } = signIn(db)
  expect(lockState(db, token, Date.now() + 10 * IDLE_MS)).toBe('off')
})

test('the lock closes after the app has been left alone, and use keeps it open', async () => {
  const { db, token } = await locked()
  const t = Date.now()
  expect(lockState(db, token, t + IDLE_MS - 1000)).toBe('on')
  expect(lockState(db, token, t + 2 * IDLE_MS - 2000)).toBe('on')
  expect(lockState(db, token, t + 4 * IDLE_MS)).toBe('locked')
  // Sekali terkunci tetap terkunci; permintaan berikutnya tidak membukanya.
  expect(lockState(db, token, t + 4 * IDLE_MS + 1)).toBe('locked')
})

test('Face ID opens it again, and each challenge works once', async () => {
  const { db, token, phone } = await locked()
  lockNow(db, token)
  expect(lockState(db, token)).toBe('locked')
  const answer = phone.get((await unlockOptions(db, token, origin)).challenge)
  await unlock(db, token, origin, answer)
  expect(lockState(db, token)).toBe('on')
  lockNow(db, token)
  await expect(unlock(db, token, origin, answer)).rejects.toMatchObject({ status: 422 })
  expect(lockState(db, token)).toBe('locked')
})

test('it stays locked without a face, for another phone, another site, or a made-up answer', async () => {
  const { db, token, phone } = await locked()
  lockNow(db, token)
  const attempts = [
    (c: string) => phone.get(c, { verified: false }),
    (c: string) => softAuthenticator(origin).get(c),
    (c: string) => ({ ...softAuthenticator(origin).get(c), id: phone.id, rawId: phone.id }),
    (c: string) => phone.get(c, { from: 'https://jahat.test' }),
    () => phone.get('dGViYWthbg'),
    () => ({}),
    () => undefined,
  ]
  for (const attempt of attempts) {
    const { challenge } = await unlockOptions(db, token, origin)
    await expect(unlock(db, token, origin, attempt(challenge))).rejects.toMatchObject({ status: 422 })
    expect(lockState(db, token)).toBe('locked')
  }
})

test('one session\'s challenge cannot open another session', async () => {
  const { db, token, phone } = await locked()
  const other = signIn(db).token
  relock(db, other, phone.id)
  lockNow(db, token)
  const { challenge } = await unlockOptions(db, other, origin)
  await expect(unlock(db, token, origin, phone.get(challenge))).rejects.toMatchObject({ status: 422 })
})

test('signing in again on the same phone keeps the lock, but only for its owner', async () => {
  const { db, token, phone } = await locked()
  logout(db, token)
  const again = signIn(db).token
  expect(relock(db, again, phone.id)).toBe(true)
  expect(lockState(db, again)).toBe('on')
  const stranger = signIn(db, 'b@x.id').token
  expect(relock(db, stranger, phone.id)).toBe(false)
  expect(relock(db, stranger, undefined)).toBe(false)
  expect(lockState(db, stranger)).toBe('off')
})

test('turning it off removes the key and leaves the session signed in', async () => {
  const { db, token } = await locked()
  disableLock(db, token)
  expect(lockState(db, token, Date.now() + 10 * IDLE_MS)).toBe('off')
  expect(getSessionUser(db, token)).not.toBeNull()
  expect(db.prepare('SELECT count(*) AS n FROM passkeys').get()).toEqual({ n: 0 })
})
