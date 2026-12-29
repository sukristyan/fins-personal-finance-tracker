import type { GoalEntryInput, GoalInput } from '#shared/schemas'
import type { Entry, Goal } from '#shared/types'
import type { Db } from '../db'
import { AppError, notFound } from '../utils/errors'
import { assertOwned, removeOwned } from './common'

export function listGoals(db: Db, userId: number): Goal[] {
  const rows = db.prepare(`
    SELECT g.id, g.name, g.target_amount AS targetAmount, g.deadline,
      coalesce((SELECT sum(amount) FROM goal_entries WHERE goal_id = g.id), 0) AS saved
    FROM goals g WHERE g.user_id = ? ORDER BY g.id`).all(userId) as Omit<Goal, 'percent'>[]
  return rows.map((g) => ({ ...g, percent: Math.floor((g.saved * 100) / g.targetAmount) }))
}
const get = (db: Db, userId: number, id: number) => listGoals(db, userId).find((g) => g.id === id)!

export function createGoal(db: Db, userId: number, input: GoalInput): Goal {
  const r = db.prepare('INSERT INTO goals (user_id, name, target_amount, deadline) VALUES (?, ?, ?, ?)')
    .run(userId, input.name, input.targetAmount, input.deadline)
  return get(db, userId, Number(r.lastInsertRowid))
}
export function updateGoal(db: Db, userId: number, id: number, input: GoalInput): Goal {
  assertOwned(db, userId, 'goals', id)
  db.prepare('UPDATE goals SET name = ?, target_amount = ?, deadline = ? WHERE id = ? AND user_id = ?')
    .run(input.name, input.targetAmount, input.deadline, id, userId)
  return get(db, userId, id)
}
export const removeGoal = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'goals', id)

export function listGoalEntries(db: Db, userId: number, id: number): Entry[] {
  assertOwned(db, userId, 'goals', id)
  return db.prepare('SELECT id, amount, date FROM goal_entries WHERE goal_id = ? ORDER BY date DESC, id DESC').all(id) as Entry[]
}
export function addGoalEntry(db: Db, userId: number, id: number, input: GoalEntryInput): Goal {
  assertOwned(db, userId, 'goals', id)
  if (get(db, userId, id).saved + input.amount < 0) throw new AppError(422, 'Penarikan melebihi tabungan yang terkumpul')
  db.prepare('INSERT INTO goal_entries (user_id, goal_id, amount, date) VALUES (?, ?, ?, ?)').run(userId, id, input.amount, input.date)
  return get(db, userId, id)
}
export function removeGoalEntry(db: Db, userId: number, id: number, entryId: number): void {
  const entry = listGoalEntries(db, userId, id).find((e) => e.id === entryId)
  if (!entry) throw notFound('Setoran')
  if (get(db, userId, id).saved - entry.amount < 0) throw new AppError(422, 'Tidak bisa dihapus karena sebagian setoran ini sudah ditarik')
  db.prepare('DELETE FROM goal_entries WHERE id = ? AND user_id = ?').run(entryId, userId)
}
