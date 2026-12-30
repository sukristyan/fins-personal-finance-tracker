import { expect, test } from 'vitest'
import { addPeriod, todayJakarta } from '#shared/dates'
import { investmentCreateSchema, investmentEntrySchema } from '#shared/schemas'
import { addInvestmentEntry, createInvestment, listInvestmentEntries, listInvestments, removeInvestment, removeInvestmentEntry, updateInvestment } from '../../server/services/investments'
import { getDashboard } from '../../server/services/reports'
import { listWallets } from '../../server/services/wallets'
import { expectStatus, setup } from './helpers'

const input = { name: 'Reksa dana', platform: 'Bibit', kind: 'mutual_fund' as const, note: '' }
const add = (type: 'deposit' | 'withdraw' | 'value', amount: number, date: string) => ({ type, amount, date })

test('the value follows deposits, withdrawals and the latest valuation', () => {
  const { db, a } = setup()
  const i = createInvestment(db, a.id, input, '2026-01-01')
  expect(i).toMatchObject({ value: 0, deposited: 0, gain: 0, gainPercent: 0, valuedAt: null })
  expect(addInvestmentEntry(db, a.id, i.id, add('deposit', 1000, '2026-01-01'))).toMatchObject({ value: 1000, gain: 0 })
  expect(addInvestmentEntry(db, a.id, i.id, add('value', 1200, '2026-02-01'))).toMatchObject({ value: 1200, gain: 200, gainPercent: 20, valuedAt: '2026-02-01' })
  expect(addInvestmentEntry(db, a.id, i.id, add('deposit', 1000, '2026-02-02'))).toMatchObject({ value: 2200, deposited: 2000, gain: 200, gainPercent: 10 })
  expect(addInvestmentEntry(db, a.id, i.id, add('withdraw', 700, '2026-02-03'))).toMatchObject({ value: 1500, withdrawn: 700, gain: 200 })
  // Setoran lama yang baru dicatat sudah termasuk dalam nilai yang diperbarui sesudahnya.
  expect(addInvestmentEntry(db, a.id, i.id, add('deposit', 100, '2026-01-15'))).toMatchObject({ value: 1500, deposited: 2100, gain: 100 })
  expect(addInvestmentEntry(db, a.id, i.id, add('value', 0, '2026-03-01'))).toMatchObject({ value: 0, gain: -1400 })
})
test('an existing holding starts with its capital and current value', () => {
  const { db, a } = setup()
  expect(createInvestment(db, a.id, { ...input, capital: 1000, value: 900 }, '2026-01-01')).toMatchObject({ value: 900, deposited: 1000, gain: -100, gainPercent: -10 })
  expect(createInvestment(db, a.id, { ...input, capital: 500 }, '2026-01-01')).toMatchObject({ value: 500, gain: 0 })
  expect(createInvestment(db, a.id, { ...input, value: 700 }, '2026-01-01')).toMatchObject({ value: 700, deposited: 700, gain: 0 })
})
test('withdrawals can never exceed the value, also when history is edited', () => {
  const { db, a, b } = setup()
  const i = createInvestment(db, a.id, input, '2026-01-01')
  expectStatus(422, () => addInvestmentEntry(db, a.id, i.id, add('withdraw', 1, '2026-01-01')))
  addInvestmentEntry(db, a.id, i.id, add('deposit', 600, '2026-01-01'))
  addInvestmentEntry(db, a.id, i.id, add('withdraw', 100, '2026-01-02'))
  expectStatus(422, () => addInvestmentEntry(db, a.id, i.id, add('withdraw', 1, '2025-12-31')))
  const [out, deposit] = listInvestmentEntries(db, a.id, i.id)
  expect(out).toMatchObject({ type: 'withdraw', amount: 100 })
  expectStatus(422, () => removeInvestmentEntry(db, a.id, i.id, deposit!.id))
  expectStatus(404, () => removeInvestmentEntry(db, b.id, i.id, out!.id))
  removeInvestmentEntry(db, a.id, i.id, out!.id)
  expect(listInvestments(db, a.id)[0]!.value).toBe(600)
})
test('investments are private and separate from wallets', () => {
  const { db, a, b } = setup()
  const before = listWallets(db, a.id)
  const i = createInvestment(db, a.id, { ...input, value: 700 }, '2026-01-01')
  expect(listWallets(db, a.id)).toEqual(before)
  expect(getDashboard(db, a.id, '2026-01-01')).toMatchObject({ totalBalance: 1_000_000, totalInvestments: 700 })
  expect(getDashboard(db, b.id, '2026-01-01').totalInvestments).toBe(0)
  expect(listInvestments(db, b.id)).toEqual([])
  expectStatus(404, () => updateInvestment(db, b.id, i.id, input))
  expectStatus(404, () => addInvestmentEntry(db, b.id, i.id, add('deposit', 1, '2026-01-01')))
  expectStatus(404, () => listInvestmentEntries(db, b.id, i.id))
  expectStatus(404, () => removeInvestment(db, b.id, i.id))
  expect(updateInvestment(db, a.id, i.id, { ...input, platform: 'Ajaib' })).toMatchObject({ platform: 'Ajaib', value: 700 })
  removeInvestment(db, a.id, i.id)
  expect(listInvestments(db, a.id)).toEqual([])
})
test('validates entries and new investments', () => {
  const today = todayJakarta()
  const ok = (type: string, amount: number, date = today) => investmentEntrySchema.safeParse({ type, amount, date }).success
  expect([ok('deposit', 1), ok('value', 0), ok('deposit', 0), ok('withdraw', -1), ok('deposit', 1.5), ok('lain', 1)]).toEqual([true, true, false, false, false, false])
  expect(ok('value', 1, addPeriod(today, 'daily', 1))).toBe(false)
  expect(investmentCreateSchema.safeParse({ name: 'Emas', platform: 'Pegadaian', kind: 'gold', capital: null, value: null }).success).toBe(true)
  expect(investmentCreateSchema.safeParse({ name: 'Emas', platform: '', kind: 'gold' }).success).toBe(false)
})
