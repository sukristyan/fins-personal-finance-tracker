import { installments } from '#shared/installments'
import type { DebtInput, DebtPaymentInput } from '#shared/schemas'
import type { Debt, Entry } from '#shared/types'
import type { Db } from '../db'
import { AppError, notFound } from '../utils/errors'
import { assertOwned, removeOwned } from './common'

export function listDebts(db: Db, userId: number): Debt[] {
  const rows = db.prepare(`
    SELECT d.id, d.kind, d.person, d.amount, d.due_date AS dueDate, d.tenor, d.note,
      coalesce((SELECT sum(amount) FROM debt_payments WHERE debt_id = d.id), 0) AS paid
    FROM debts d WHERE d.user_id = ? ORDER BY d.id`).all(userId) as Omit<Debt, 'remaining' | 'settled' | 'installments' | 'nextDue'>[]
  const order = (d: Debt) => (d.settled ? '2' : d.nextDue ? `0${d.nextDue}` : '1')
  return rows.map((d) => {
    const bills = installments(d)
    return { ...d, remaining: d.amount - d.paid, settled: d.paid >= d.amount, installments: bills, nextDue: bills.find((i) => i.paid < i.amount)?.dueDate ?? null }
  }).sort((a, b) => order(a).localeCompare(order(b)))
}
const get = (db: Db, userId: number, id: number) => listDebts(db, userId).find((d) => d.id === id)!

export function createDebt(db: Db, userId: number, input: DebtInput): Debt {
  const r = db.prepare('INSERT INTO debts (user_id, kind, person, amount, due_date, tenor, note) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(userId, input.kind, input.person, input.amount, input.dueDate, input.tenor, input.note)
  return get(db, userId, Number(r.lastInsertRowid))
}
export function updateDebt(db: Db, userId: number, id: number, input: DebtInput): Debt {
  assertOwned(db, userId, 'debts', id)
  if (input.amount < get(db, userId, id).paid) throw new AppError(422, 'Jumlah tidak boleh kurang dari yang sudah dibayar')
  db.prepare('UPDATE debts SET kind = ?, person = ?, amount = ?, due_date = ?, tenor = ?, note = ? WHERE id = ? AND user_id = ?')
    .run(input.kind, input.person, input.amount, input.dueDate, input.tenor, input.note, id, userId)
  return get(db, userId, id)
}
export const removeDebt = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'debts', id)

export function listDebtPayments(db: Db, userId: number, id: number): Entry[] {
  assertOwned(db, userId, 'debts', id)
  return db.prepare('SELECT id, amount, date FROM debt_payments WHERE debt_id = ? ORDER BY date DESC, id DESC').all(id) as Entry[]
}
export function addDebtPayment(db: Db, userId: number, id: number, input: DebtPaymentInput): Debt {
  assertOwned(db, userId, 'debts', id)
  if (input.amount > get(db, userId, id).remaining) throw new AppError(422, 'Pembayaran melebihi sisa utang')
  db.prepare('INSERT INTO debt_payments (user_id, debt_id, amount, date) VALUES (?, ?, ?, ?)').run(userId, id, input.amount, input.date)
  return get(db, userId, id)
}
export function removeDebtPayment(db: Db, userId: number, id: number, paymentId: number): void {
  assertOwned(db, userId, 'debts', id)
  const r = db.prepare('DELETE FROM debt_payments WHERE id = ? AND debt_id = ? AND user_id = ?').run(paymentId, id, userId)
  if (!r.changes) throw notFound('Pembayaran')
}
