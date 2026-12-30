import type { TransactionFilter, TransactionInput } from '#shared/schemas'
import type { Transaction } from '#shared/types'
import type { Db } from '../db'
import { AppError } from '../utils/errors'
import { assertCategoryType, assertOwned, removeOwned } from './common'

const select = `
  SELECT t.id, t.type, t.amount, t.date, t.note,
    t.wallet_id AS walletId, w.name AS walletName,
    t.to_wallet_id AS toWalletId, tw.name AS toWalletName,
    t.category_id AS categoryId, c.name AS categoryName, c.color AS categoryColor
  FROM transactions t
  JOIN wallets w ON w.id = t.wallet_id
  LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
  LEFT JOIN categories c ON c.id = t.category_id`
const get = (db: Db, id: number) => db.prepare(`${select} WHERE t.id = ?`).get(id) as Transaction

export function getTransaction(db: Db, userId: number, id: number): Transaction {
  assertOwned(db, userId, 'transactions', id)
  return get(db, id)
}

function where(userId: number, f: TransactionFilter) {
  const conds = ['t.user_id = @userId']
  if (f.q) conds.push("(t.note LIKE @like ESCAPE '\\' OR c.name LIKE @like ESCAPE '\\')")
  if (f.type) conds.push('t.type = @type')
  if (f.walletId) conds.push('(t.wallet_id = @walletId OR t.to_wallet_id = @walletId)')
  if (f.categoryId) conds.push('t.category_id = @categoryId')
  if (f.from) conds.push('t.date >= @from')
  if (f.to) conds.push('t.date <= @to')
  return {
    sql: conds.join(' AND '),
    params: {
      userId, like: `%${(f.q ?? '').replace(/[\\%_]/g, '\\$&')}%`, type: f.type ?? null,
      walletId: f.walletId ?? null, categoryId: f.categoryId ?? null, from: f.from ?? null, to: f.to ?? null,
    },
  }
}

export function listAllTransactions(db: Db, userId: number, filter: TransactionFilter): Transaction[] {
  const w = where(userId, filter)
  return db.prepare(`${select} WHERE ${w.sql} ORDER BY t.date DESC, t.id DESC`).all(w.params) as Transaction[]
}

export function listTransactions(db: Db, userId: number, filter: TransactionFilter): { items: Transaction[]; total: number } {
  const { page = 1, perPage = 20 } = filter
  const w = where(userId, filter)
  const { total } = db.prepare(`SELECT count(*) AS total FROM transactions t LEFT JOIN categories c ON c.id = t.category_id WHERE ${w.sql}`)
    .get(w.params) as { total: number }
  const items = db.prepare(`${select} WHERE ${w.sql} ORDER BY t.date DESC, t.id DESC LIMIT @limit OFFSET @offset`)
    .all({ ...w.params, limit: perPage, offset: (page - 1) * perPage }) as Transaction[]
  return { items, total }
}

function columns(db: Db, userId: number, input: TransactionInput) {
  assertOwned(db, userId, 'wallets', input.walletId)
  if (input.type === 'transfer') {
    assertOwned(db, userId, 'wallets', input.toWalletId)
    if (input.toWalletId === input.walletId) throw new AppError(422, 'Dompet tujuan harus berbeda dari dompet asal')
  } else {
    assertCategoryType(db, userId, input.categoryId, input.type)
  }
  return [
    input.type, input.amount, input.date, input.note, input.walletId,
    input.type === 'transfer' ? input.toWalletId : null,
    input.type === 'transfer' ? null : input.categoryId,
  ]
}

export function createTransaction(db: Db, userId: number, input: TransactionInput): Transaction {
  const r = db.prepare(`INSERT INTO transactions (type, amount, date, note, wallet_id, to_wallet_id, category_id, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(...columns(db, userId, input), userId)
  return get(db, Number(r.lastInsertRowid))
}

export function updateTransaction(db: Db, userId: number, id: number, input: TransactionInput): Transaction {
  assertOwned(db, userId, 'transactions', id)
  // Bila tanggalnya diubah, lepaskan dari jadwal agar tidak bentrok dengan catatan otomatis di tanggal itu.
  db.prepare(`UPDATE transactions SET type = ?, amount = ?, date = ?, note = ?, wallet_id = ?, to_wallet_id = ?, category_id = ?,
    recurring_id = CASE WHEN date = ? THEN recurring_id END
    WHERE id = ? AND user_id = ?`).run(...columns(db, userId, input), input.date, id, userId)
  return get(db, id)
}
export const removeTransaction = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'transactions', id)
