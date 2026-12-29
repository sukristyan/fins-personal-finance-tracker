import { expect, test } from 'vitest'
import { createCategory, listCategories, removeCategory, updateCategory } from '../../server/services/categories'
import { createTransaction } from '../../server/services/transactions'
import { expectStatus, setup } from './helpers'

test('a used category cannot be deleted', () => {
  const { db, a } = setup()
  createTransaction(db, a.id, { type: 'expense', amount: 1, date: '2027-01-01', note: '', walletId: a.bank, categoryId: a.food })
  expectStatus(409, () => removeCategory(db, a.id, a.food))
  removeCategory(db, a.id, a.salary)
  expect(listCategories(db, a.id).some((c) => c.id === a.salary)).toBe(false)
})
test('renaming keeps the type and duplicates are refused', () => {
  const { db, a, b } = setup()
  expect(updateCategory(db, a.id, a.food, { name: 'Jajan', color: '#000000' })).toMatchObject({ name: 'Jajan', type: 'expense' })
  expectStatus(409, () => createCategory(db, a.id, { name: 'Jajan', type: 'expense', color: '#000000' }))
  expectStatus(404, () => updateCategory(db, b.id, a.food, { name: 'X', color: '#000000' }))
  expectStatus(404, () => removeCategory(db, b.id, a.food))
})
