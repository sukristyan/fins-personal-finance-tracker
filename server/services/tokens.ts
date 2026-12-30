import { randomBytes } from 'node:crypto'
import type { TokenInput } from '#shared/schemas'
import type { ApiToken, User } from '#shared/types'
import type { Db } from '../db'
import { digest, findUser } from './auth'
import { removeOwned } from './common'

export function listTokens(db: Db, userId: number): ApiToken[] {
  const rows = db.prepare(`SELECT id, name, can_write AS canWrite, created_at AS createdAt, last_used_at AS lastUsedAt
    FROM api_tokens WHERE user_id = ? ORDER BY id`).all(userId) as (Omit<ApiToken, 'canWrite'> & { canWrite: number })[]
  return rows.map((t) => ({ ...t, canWrite: !!t.canWrite }))
}

/** Token utuh hanya ada di hasil fungsi ini; yang disimpan cuma hash-nya. */
export function createToken(db: Db, userId: number, input: TokenInput): { id: number; token: string } {
  const token = `fins_${randomBytes(32).toString('hex')}`
  const r = db.prepare('INSERT INTO api_tokens (user_id, name, token_hash, can_write, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(userId, input.name, digest(token), input.canWrite ? 1 : 0, Date.now())
  return { id: Number(r.lastInsertRowid), token }
}
export const removeToken = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'api_tokens', id)

export function getTokenUser(db: Db, token: string): { user: User; canWrite: boolean } | null {
  const row = db.prepare('SELECT id, user_id AS userId, can_write AS canWrite FROM api_tokens WHERE token_hash = ?')
    .get(digest(token)) as { id: number; userId: number; canWrite: number } | undefined
  if (!row) return null
  db.prepare('UPDATE api_tokens SET last_used_at = ? WHERE id = ?').run(Date.now(), row.id)
  return { user: findUser(db, row.userId), canWrite: !!row.canWrite }
}
