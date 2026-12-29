import { expect, test } from 'vitest'
import { upsertBudget } from '../../server/services/budgets'
import { getDashboard, getReport } from '../../server/services/reports'
import { createTransaction } from '../../server/services/transactions'
import { setup } from './helpers'

function filled() {
  const s = setup()
  const { db, a } = s
  createTransaction(db, a.id, { type: 'income', amount: 900, date: '2026-12-31', note: '', walletId: a.bank, categoryId: a.salary })
  createTransaction(db, a.id, { type: 'expense', amount: 300, date: '2027-02-01', note: '', walletId: a.bank, categoryId: a.food })
  createTransaction(db, a.id, { type: 'transfer', amount: 5000, date: '2027-02-01', note: '', walletId: a.bank, toWalletId: a.ewallet })
  return s
}
test('report totals exclude transfers and include empty months', () => {
  const { db, a, b } = filled()
  const r = getReport(db, a.id, { from: '2026-12-01', to: '2027-02-28' })
  expect(r).toMatchObject({ income: 900, expense: 300, net: 600 })
  expect(r.byMonth).toEqual([
    { month: '2026-12', income: 900, expense: 0 },
    { month: '2027-01', income: 0, expense: 0 },
    { month: '2027-02', income: 0, expense: 300 },
  ])
  expect(r.byCategory.map((c) => [c.name, c.total])).toEqual([['Gaji Uji', 900], ['Makan Uji', 300]])
  expect(getReport(db, b.id, { from: '2026-12-01', to: '2027-02-28' }).net).toBe(0)
})
test('dashboard summarises balance, this month, trend and budget alerts', () => {
  const { db, a } = filled()
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-02', amount: 300 })
  const d = getDashboard(db, a.id, '2027-02-15')
  expect(d.totalBalance).toBe(1_000_600)
  expect(d.month).toEqual({ income: 0, expense: 300 })
  expect(d.trend.map((t) => t.month)).toEqual(['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'])
  expect(d.recent).toHaveLength(3)
  expect(d.budgetAlerts).toMatchObject([{ status: 'warning' }])
})
