import { expect, test } from 'vitest'
import { addDebtPayment, createDebt, listDebtPayments, listDebts, removeDebt, removeDebtPayment, updateDebt } from '../../server/services/debts'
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
test('a mistaken payment can be removed, only by its owner', () => {
  const { db, a, b } = setup()
  const d = createDebt(db, a.id, input)
  const other = createDebt(db, a.id, input)
  addDebtPayment(db, a.id, d.id, { amount: 1000, date: '2027-01-01' })
  const id = listDebtPayments(db, a.id, d.id)[0]!.id
  expectStatus(404, () => removeDebtPayment(db, b.id, d.id, id))
  expectStatus(404, () => removeDebtPayment(db, a.id, other.id, id))
  removeDebtPayment(db, a.id, d.id, id)
  expect(listDebts(db, a.id).find((x) => x.id === d.id)).toMatchObject({ remaining: 1000, settled: false })
})
