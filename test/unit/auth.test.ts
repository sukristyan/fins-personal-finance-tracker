import { beforeEach, expect, test } from 'vitest'
import { createDb, type Db } from '../../server/db'
import { changePassword, getSessionUser, login, logout, register, updateProfile } from '../../server/services/auth'
import { createLoginLimiter } from '../../server/utils/limiter'
import { expectStatus } from './helpers'

let db: Db
const cred = { email: 'budi@x.id', password: 'rahasia123' }
beforeEach(() => {
  db = createDb(':memory:')
  register(db, { name: 'Budi', ...cred })
})

test('new account starts with default categories and a cash wallet', () => {
  const count = (t: string) => (db.prepare(`SELECT count(*) n FROM ${t}`).get() as { n: number }).n
  expect(count('categories')).toBeGreaterThan(5)
  expect(db.prepare('SELECT name FROM wallets').all()).toEqual([{ name: 'Tunai' }])
})
test('rejects an email already used in different letter case', () => {
  expectStatus(409, () => register(db, { name: 'X', email: 'BUDI@x.id', password: 'rahasia123' }))
})
test('login creates a session and logout ends it', () => {
  const { token, user } = login(db, { ...cred, email: 'Budi@X.id' })
  expect(getSessionUser(db, token)).toEqual({ id: user.id, name: 'Budi', email: 'budi@x.id', avatar: null })
  logout(db, token)
  expect(getSessionUser(db, token)).toBeNull()
})
test('wrong password and unknown email give the same answer', () => {
  const err = (email: string) => {
    try { login(db, { email, password: 'salah-sekali' }) } catch (e) { return e as { status: number; message: string } }
  }
  expect(err(cred.email)).toMatchObject({ status: 401 })
  expect(err('tidakada@x.id')?.message).toBe(err(cred.email)?.message)
})
test('neither passwords nor session tokens are stored in readable form', () => {
  const { token } = login(db, cred)
  const dump = JSON.stringify([db.prepare('SELECT * FROM users').all(), db.prepare('SELECT * FROM sessions').all()])
  expect(dump).not.toContain(cred.password)
  expect(dump).not.toContain(token)
})
test('expired session is not accepted', () => {
  const { token } = login(db, cred)
  db.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1)
  expect(getSessionUser(db, token)).toBeNull()
})
test('changing the password ends other sessions but keeps this one', () => {
  const mine = login(db, cred)
  const other = login(db, cred)
  changePassword(db, mine.user.id, { current: cred.password, next: 'baru-sekali' }, mine.token)
  expect(getSessionUser(db, mine.token)).not.toBeNull()
  expect(getSessionUser(db, other.token)).toBeNull()
  expectStatus(401, () => login(db, cred))
  login(db, { ...cred, password: 'baru-sekali' })
})
test('changing the password requires the current one', () => {
  const { user, token } = login(db, cred)
  expectStatus(422, () => changePassword(db, user.id, { current: 'salah', next: 'baru-sekali' }, token))
})
test('profile email cannot collide with another account', () => {
  const other = register(db, { name: 'Ani', email: 'ani@x.id', password: 'rahasia123' })
  expect(updateProfile(db, other.id, { name: 'Ani B', email: 'ani@x.id' }).name).toBe('Ani B')
  expectStatus(409, () => updateProfile(db, other.id, { name: 'Ani', email: 'budi@x.id' }))
})
test('blocks login after ten failures until the window passes', () => {
  let now = 0
  const l = createLoginLimiter({ max: 10, windowMs: 1000, now: () => now })
  for (let i = 0; i < 10; i++) { l.check('k'); l.fail('k') }
  expectStatus(429, () => l.check('k'))
  l.check('lain')
  now = 1001
  l.check('k')
})
