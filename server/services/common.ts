import type { Db } from '../db'
import { AppError, notFound } from '../utils/errors'

const labels = {
  wallets: 'Dompet', categories: 'Kategori', transactions: 'Transaksi', budgets: 'Budget',
  goals: 'Target', investments: 'Investasi', debts: 'Catatan utang', recurring: 'Transaksi berulang', api_tokens: 'Token',
  notify_channels: 'Channel', notify_rules: 'Pengingat',
} as const
export type OwnedTable = keyof typeof labels

export function assertOwned(db: Db, userId: number, table: OwnedTable, id: number): void {
  if (!db.prepare(`SELECT 1 FROM ${table} WHERE id = ? AND user_id = ?`).get(id, userId)) throw notFound(labels[table])
}

export function removeOwned(db: Db, userId: number, table: OwnedTable, id: number): void {
  assertOwned(db, userId, table, id)
  try {
    db.prepare(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`).run(id, userId)
  } catch (e) {
    if (String((e as { code?: string }).code).startsWith('SQLITE_CONSTRAINT')) {
      throw new AppError(409, `${labels[table]} masih dipakai oleh transaksi, jadi tidak bisa dihapus`)
    }
    throw e
  }
}

export function onDuplicate<T>(message: string, fn: () => T): T {
  try {
    return fn()
  } catch (e) {
    if ((e as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') throw new AppError(409, message)
    throw e
  }
}

export function assertCategoryType(db: Db, userId: number, categoryId: number, type: string): void {
  assertOwned(db, userId, 'categories', categoryId)
  const c = db.prepare('SELECT type FROM categories WHERE id = ?').get(categoryId) as { type: string }
  if (c.type !== type) throw new AppError(422, 'Kategori tidak sesuai dengan tipe transaksi')
}

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export function pickByName<T extends { id: number; name: string }>(what: string, items: T[], name: string): T {
  const found = items.find((i) => sameName(i.name, name))
  if (found) return found
  throw new AppError(404, `${what} "${name}" tidak ditemukan. Pilihan: ${items.map((i) => i.name).join(', ') || '(belum ada)'}`)
}
