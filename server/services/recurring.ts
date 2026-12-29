import { addPeriod, todayJakarta } from '#shared/dates'
import type { RecurringInput } from '#shared/schemas'
import type { Recurring } from '#shared/types'
import type { Db } from '../db'
import { assertCategoryType, assertOwned, removeOwned } from './common'

type Row = Omit<Recurring, 'active'> & { active: number; anchorDay: number; userId: number }
const select = `
  SELECT r.id, r.user_id AS userId, r.type, r.amount, r.wallet_id AS walletId, w.name AS walletName,
    r.category_id AS categoryId, c.name AS categoryName, r.note, r.frequency,
    r.anchor_day AS anchorDay, r.next_date AS nextDate, r.end_date AS endDate, r.active
  FROM recurring r JOIN wallets w ON w.id = r.wallet_id JOIN categories c ON c.id = r.category_id`
const getRow = (db: Db, id: number) => db.prepare(`${select} WHERE r.id = ?`).get(id) as Row
const present = ({ anchorDay: _a, userId: _u, active, ...r }: Row): Recurring => ({ ...r, active: !!active })

export const listRecurring = (db: Db, userId: number): Recurring[] =>
  (db.prepare(`${select} WHERE r.user_id = ? ORDER BY r.active DESC, r.next_date, r.id`).all(userId) as Row[]).map(present)

function assertRefs(db: Db, userId: number, input: RecurringInput) {
  assertOwned(db, userId, 'wallets', input.walletId)
  assertCategoryType(db, userId, input.categoryId, input.type)
}
const dayOf = (date: string) => Number(date.slice(8))

export function createRecurring(db: Db, userId: number, input: RecurringInput): Recurring {
  assertRefs(db, userId, input)
  const r = db.prepare(`INSERT INTO recurring (user_id, type, amount, wallet_id, category_id, note, frequency, anchor_day, next_date, end_date, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(userId, input.type, input.amount, input.walletId, input.categoryId, input.note, input.frequency,
      dayOf(input.nextDate), input.nextDate, input.endDate, input.active ? 1 : 0)
  return present(getRow(db, Number(r.lastInsertRowid)))
}

export function updateRecurring(db: Db, userId: number, id: number, input: RecurringInput, today = todayJakarta()): Recurring {
  assertOwned(db, userId, 'recurring', id)
  assertRefs(db, userId, input)
  const old = getRow(db, id)
  const sameDate = input.nextDate === old.nextDate
  // Jangkar hanya bermakna untuk jadwal bulanan/tahunan; dari harian/mingguan ikuti tanggal berikutnya.
  const anchored = old.frequency === 'monthly' || old.frequency === 'yearly'
  const anchor = sameDate && anchored ? old.anchorDay : dayOf(input.nextDate)
  let next = input.nextDate
  // Masa jeda tidak ikut dicatat saat jadwal diaktifkan kembali.
  if (sameDate && input.active && !old.active) while (next < today) next = addPeriod(next, input.frequency, anchor)
  db.prepare(`UPDATE recurring SET type = ?, amount = ?, wallet_id = ?, category_id = ?, note = ?, frequency = ?,
    anchor_day = ?, next_date = ?, end_date = ?, active = ? WHERE id = ? AND user_id = ?`)
    .run(input.type, input.amount, input.walletId, input.categoryId, input.note, input.frequency,
      anchor, next, input.endDate, input.active ? 1 : 0, id, userId)
  return present(getRow(db, id))
}
export const removeRecurring = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'recurring', id)

/** Mencatat semua jadwal yang jatuh tempo sampai `today`. Aman dipanggil berulang kali. */
export function runDue(db: Db, today: string, userId?: number): number {
  return db.transaction(() => {
    const due = db.prepare(`${select} WHERE r.active = 1 AND r.next_date <= @today AND (@userId IS NULL OR r.user_id = @userId)`)
      .all({ today, userId: userId ?? null }) as Row[]
    const insert = db.prepare(`INSERT INTO transactions (user_id, type, amount, date, note, wallet_id, category_id, recurring_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (recurring_id, date) DO NOTHING`)
    const advance = db.prepare('UPDATE recurring SET next_date = ?, active = ? WHERE id = ?')
    let count = 0
    for (const r of due) {
      const ended = (d: string) => r.endDate !== null && d > r.endDate
      let next = r.nextDate
      while (next <= today && !ended(next)) {
        count += insert.run(r.userId, r.type, r.amount, next, r.note, r.walletId, r.categoryId, r.id).changes
        next = addPeriod(next, r.frequency, r.anchorDay)
      }
      advance.run(next, ended(next) ? 0 : 1, r.id)
    }
    return count
  }).immediate()
}
