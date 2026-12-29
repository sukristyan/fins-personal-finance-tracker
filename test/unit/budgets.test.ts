import { expect, test } from 'vitest'
import { listBudgets, removeBudget, upsertBudget } from '../../server/services/budgets'
import { createTransaction } from '../../server/services/transactions'
import { expectStatus, setup } from './helpers'

test.each([[79, 'ok'], [80, 'warning'], [100, 'warning'], [101, 'over']])('spending %i of 100 is %s', (spent, status) => {
  const { db, a } = setup()
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 100 })
  createTransaction(db, a.id, { type: 'expense', amount: spent, date: '2027-01-31', note: '', walletId: a.bank, categoryId: a.food })
  expect(listBudgets(db, a.id, '2027-01')).toMatchObject([{ spent, status, percent: spent, categoryName: 'Makan Uji' }])
})
test('99.6% of a budget is not shown as over or as 100%', () => {
  const { db, a } = setup()
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 1000 })
  createTransaction(db, a.id, { type: 'expense', amount: 996, date: '2027-01-31', note: '', walletId: a.bank, categoryId: a.food })
  expect(listBudgets(db, a.id, '2027-01')[0]).toMatchObject({ percent: 99, status: 'warning' })
})
test('ignores other months and transfers', () => {
  const { db, a } = setup()
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 100 })
  createTransaction(db, a.id, { type: 'expense', amount: 50, date: '2027-02-01', note: '', walletId: a.bank, categoryId: a.food })
  createTransaction(db, a.id, { type: 'transfer', amount: 50, date: '2027-01-02', note: '', walletId: a.bank, toWalletId: a.ewallet })
  expect(listBudgets(db, a.id, '2027-01')[0]!.spent).toBe(0)
  expect(listBudgets(db, a.id, '2027-02')).toEqual([])
})
test('setting a budget again replaces it; income categories are refused', () => {
  const { db, a } = setup()
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 100 })
  upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 200 })
  expect(listBudgets(db, a.id, '2027-01').map((b) => b.amount)).toEqual([200])
  expectStatus(422, () => upsertBudget(db, a.id, { categoryId: a.salary, month: '2027-01', amount: 1 }))
})
test('budgets are private', () => {
  const { db, a, b } = setup()
  const row = upsertBudget(db, a.id, { categoryId: a.food, month: '2027-01', amount: 100 })
  expectStatus(404, () => upsertBudget(db, b.id, { categoryId: a.food, month: '2027-01', amount: 1 }))
  expectStatus(404, () => removeBudget(db, b.id, row.id))
  removeBudget(db, a.id, row.id)
  expect(listBudgets(db, a.id, '2027-01')).toEqual([])
})
