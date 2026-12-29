import { expect, test } from 'vitest'
import { addDebtPayment, createDebt, listDebtPayments, listDebts, removeDebt, updateDebt } from '../../server/services/debts'
import { expectStatus, setup } from './helpers'

const input = { kind: 'debt' as const, person: 'Ani', amount: 1000, dueDate: null, note: '' }
test('instalments reduce the remainder until settled', () => {
  const { db, a } = setup()
  const d = createDebt(db, a.id, input)
  expect(addDebtPayment(db, a.id, d.id, { amount: 400, date: '2027-01-01' })).toMatchObject({ paid: 400, remaining: 600, settled: false })
  expectStatus(422, () => addDebtPayment(db, a.id, d.id, { amount: 601, date: '2027-01-02' }))
  expect(addDebtPayment(db, a.id, d.id, { amount: 600, date: '2027-01-02' })).toMatchObject({ remaining: 0, settled: true })
  expect(listDebtPayments(db, a.id, d.id)).toHaveLength(2)
})
test('amount cannot be lowered below what was already paid', () => {
  const { db, a } = setup()
  const d = createDebt(db, a.id, input)
  addDebtPayment(db, a.id, d.id, { amount: 400, date: '2027-01-01' })
  expectStatus(422, () => updateDebt(db, a.id, d.id, { ...input, amount: 399 }))
})
test('debts are private', () => {
  const { db, a, b } = setup()
  const d = createDebt(db, a.id, input)
  expect(listDebts(db, b.id)).toEqual([])
  expectStatus(404, () => updateDebt(db, b.id, d.id, input))
  expectStatus(404, () => addDebtPayment(db, b.id, d.id, { amount: 1, date: '2027-01-01' }))
  expectStatus(404, () => listDebtPayments(db, b.id, d.id))
  expectStatus(404, () => removeDebt(db, b.id, d.id))
})
