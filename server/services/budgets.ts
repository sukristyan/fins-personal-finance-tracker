import { monthRange } from '#shared/dates'
import type { BudgetInput } from '#shared/schemas'
import type { Budget } from '#shared/types'
import type { Db } from '../db'
import { assertCategoryType, removeOwned } from './common'

export function listBudgets(db: Db, userId: number, month: string): Budget[] {
  const rows = db.prepare(`
    SELECT b.id, b.category_id AS categoryId, c.name AS categoryName, c.color AS categoryColor, b.month, b.amount,
      coalesce((SELECT sum(t.amount) FROM transactions t
        WHERE t.category_id = b.category_id AND t.type = 'expense' AND t.date BETWEEN @from AND @to), 0) AS spent
    FROM budgets b JOIN categories c ON c.id = b.category_id
    WHERE b.user_id = @userId AND b.month = @month ORDER BY c.name`)
    .all({ userId, month, ...monthRange(month) }) as Omit<Budget, 'percent' | 'status'>[]
  return rows.map((b) => ({
    ...b,
    percent: Math.floor((b.spent * 100) / b.amount),
    status: b.spent > b.amount ? 'over' : b.spent * 100 >= b.amount * 80 ? 'warning' : 'ok',
  }))
}

export function getBudget(db: Db, userId: number, id: number): Budget | undefined {
  const month = db.prepare('SELECT month FROM budgets WHERE id = ? AND user_id = ?').pluck().get(id, userId) as string | undefined
  return month === undefined ? undefined : listBudgets(db, userId, month).find((b) => b.id === id)
}
export function upsertBudget(db: Db, userId: number, input: BudgetInput): Budget {
  assertCategoryType(db, userId, input.categoryId, 'expense')
  db.prepare(`INSERT INTO budgets (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, category_id, month) DO UPDATE SET amount = excluded.amount`)
    .run(userId, input.categoryId, input.month, input.amount)
  return listBudgets(db, userId, input.month).find((b) => b.categoryId === input.categoryId)!
}
export const removeBudget = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'budgets', id)
