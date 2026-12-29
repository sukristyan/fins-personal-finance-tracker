import type { WalletInput } from '#shared/schemas'
import type { Wallet } from '#shared/types'
import type { Db } from '../db'
import { assertOwned, onDuplicate, removeOwned } from './common'

const DUPLICATE = 'Nama dompet sudah dipakai'

export function listWallets(db: Db, userId: number): Wallet[] {
  const rows = db.prepare(`
    SELECT w.id, w.name, w.type, w.initial_balance AS initialBalance, w.archived,
      w.initial_balance
      + coalesce((SELECT sum(CASE type WHEN 'income' THEN amount ELSE -amount END) FROM transactions WHERE wallet_id = w.id), 0)
      + coalesce((SELECT sum(amount) FROM transactions WHERE to_wallet_id = w.id), 0) AS balance
    FROM wallets w WHERE w.user_id = ? ORDER BY w.archived, w.id`).all(userId) as (Omit<Wallet, 'archived'> & { archived: number })[]
  return rows.map((w) => ({ ...w, archived: !!w.archived }))
}
const getWallet = (db: Db, userId: number, id: number) => listWallets(db, userId).find((w) => w.id === id)!

export function createWallet(db: Db, userId: number, input: Omit<WalletInput, 'archived'>): Wallet {
  const r = onDuplicate(DUPLICATE, () =>
    db.prepare('INSERT INTO wallets (user_id, name, type, initial_balance) VALUES (?, ?, ?, ?)').run(userId, input.name, input.type, input.initialBalance))
  return getWallet(db, userId, Number(r.lastInsertRowid))
}
export function updateWallet(db: Db, userId: number, id: number, input: WalletInput): Wallet {
  assertOwned(db, userId, 'wallets', id)
  onDuplicate(DUPLICATE, () =>
    db.prepare('UPDATE wallets SET name = ?, type = ?, initial_balance = ?, archived = ? WHERE id = ? AND user_id = ?')
      .run(input.name, input.type, input.initialBalance, input.archived ? 1 : 0, id, userId))
  return getWallet(db, userId, id)
}
export const removeWallet = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'wallets', id)
