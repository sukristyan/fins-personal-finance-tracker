import { expect, test } from 'vitest'
import { createToken, getTokenUser, listTokens, removeToken } from '../../server/services/tokens'
import { expectStatus, setup } from './helpers'

test('a token identifies its owner and access level, and only its hash is stored', () => {
  const { db, a } = setup()
  const { token } = createToken(db, a.id, { name: 'Hermes', canWrite: false })
  expect(token).toMatch(/^fins_[0-9a-f]{64}$/)
  expect(getTokenUser(db, token)).toMatchObject({ user: { id: a.id }, canWrite: false })
  expect(JSON.stringify(db.prepare('SELECT * FROM api_tokens').all())).not.toContain(token.slice(5))
  expect(JSON.stringify(listTokens(db, a.id))).not.toContain(token.slice(5))
  expect(getTokenUser(db, 'fins_salah')).toBeNull()
  expect(getTokenUser(db, '')).toBeNull()
})

test('the list shows when a token was last used', () => {
  const { db, a } = setup()
  const { token } = createToken(db, a.id, { name: 'Hermes', canWrite: true })
  expect(listTokens(db, a.id)).toMatchObject([{ name: 'Hermes', canWrite: true, lastUsedAt: null }])
  getTokenUser(db, token)
  expect(listTokens(db, a.id)[0]!.lastUsedAt).toBeGreaterThan(0)
})

test('a revoked token stops working, and other users cannot see or revoke it', () => {
  const { db, a, b } = setup()
  const { id, token } = createToken(db, a.id, { name: 'Hermes', canWrite: true })
  expect(listTokens(db, b.id)).toEqual([])
  expectStatus(404, () => removeToken(db, b.id, id))
  expect(getTokenUser(db, token)).not.toBeNull()
  removeToken(db, a.id, id)
  expect(getTokenUser(db, token)).toBeNull()
})
