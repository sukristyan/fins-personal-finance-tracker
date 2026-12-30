import { expect, test } from 'vitest'
import { addDebtPayment, createDebt, listDebtPayments, listDebts, removeDebt, removeDebtPayment, updateDebt } from '../../server/services/debts'
import { debtSchema } from '../../shared/schemas'
import { expectStatus, setup } from './helpers'

const input = { kind: 'debt' as const, person: 'Ani', amount: 1000, dueDate: null, tenor: 1, note: '' }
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

test('a tenor produces a monthly schedule and the next bill moves as it is paid', () => {
  const { db, a } = setup()
  const d = createDebt(db, a.id, { ...input, amount: 60_000, dueDate: '2027-01-10', tenor: 6 })
  expect(d).toMatchObject({ tenor: 6, nextDue: '2027-01-10' })
  expect(d.installments).toHaveLength(6)
  expect(addDebtPayment(db, a.id, d.id, { amount: 10_000, date: '2027-01-09' }).nextDue).toBe('2027-02-10')
  expect(addDebtPayment(db, a.id, d.id, { amount: 50_000, date: '2027-01-09' })).toMatchObject({ settled: true, nextDue: null })
})
test('the list is ordered by the next bill, settled last', () => {
  const { db, a } = setup()
  const make = (person: string, dueDate: string | null, tenor = 1) => createDebt(db, a.id, { ...input, person, dueDate, tenor }).id
  make('tanpa tanggal', null)
  const lama = make('cicilan', '2027-01-10', 2)
  make('sekali', '2027-01-20')
  const lunas = make('lunas', '2026-01-01')
  addDebtPayment(db, a.id, lama, { amount: 500, date: '2027-01-01' })
  addDebtPayment(db, a.id, lunas, { amount: 1000, date: '2027-01-01' })
  expect(listDebts(db, a.id).map((d) => d.person)).toEqual(['sekali', 'cicilan', 'tanpa tanggal', 'lunas'])
})
test('a tenor needs a first bill date and a sensible length', () => {
  const parse = (x: object) => debtSchema.safeParse({ kind: 'debt', person: 'Ani', amount: 1000, ...x })
  expect(parse({}).data).toMatchObject({ tenor: 1, dueDate: null })
  expect(parse({ tenor: 6 }).error?.issues[0]?.message).toMatch(/[Tt]anggal tagihan pertama/)
  expect(parse({ tenor: 6, dueDate: '2027-01-10' }).success).toBe(true)
  for (const tenor of [0, 1.5, 361]) expect(parse({ tenor, dueDate: '2027-01-10' }).success).toBe(false)
})
