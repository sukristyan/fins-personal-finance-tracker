import { expect, test } from 'vitest'
import type { RecurringInput } from '#shared/schemas'
import { createRecurring, listRecurring, removeRecurring, runDue, updateRecurring } from '../../server/services/recurring'
import { listTransactions, updateTransaction } from '../../server/services/transactions'
import { expectStatus, setup } from './helpers'

function fixture(over: Partial<RecurringInput> = {}) {
  const s = setup()
  const input: RecurringInput = {
    type: 'expense', amount: 100, walletId: s.a.bank, categoryId: s.a.food, note: 'Sewa',
    frequency: 'monthly', nextDate: '2027-01-31', endDate: null, active: true, ...over,
  }
  return { ...s, input, r: createRecurring(s.db, s.a.id, input) }
}
const dates = (f: ReturnType<typeof fixture>) => listTransactions(f.db, f.a.id, {}).items.map((t) => t.date).reverse()

test('catches up on every missed date once, returning to the 31st', () => {
  const f = fixture()
  expect(runDue(f.db, '2027-03-31')).toBe(3)
  expect(runDue(f.db, '2027-03-31')).toBe(0)
  expect(dates(f)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31'])
  expect(listRecurring(f.db, f.a.id)[0]!.nextDate).toBe('2027-04-30')
})
test('stops after the end date', () => {
  const f = fixture({ endDate: '2027-02-28' })
  expect(runDue(f.db, '2027-12-31')).toBe(2)
  expect(listRecurring(f.db, f.a.id)[0]!.active).toBe(false)
})
test('skips inactive schedules and future dates', () => {
  expect(runDue(fixture({ active: false }).db, '2027-12-31')).toBe(0)
  expect(runDue(fixture().db, '2027-01-30')).toBe(0)
})
test('moving the schedule back does not record a date twice', () => {
  const f = fixture()
  runDue(f.db, '2027-01-31')
  updateRecurring(f.db, f.a.id, f.r.id, f.input)
  expect(runDue(f.db, '2027-01-31')).toBe(0)
  expect(dates(f)).toEqual(['2027-01-31'])
})
test('editing other fields in a short month keeps the 31st', () => {
  const f = fixture()
  runDue(f.db, '2027-01-31')
  updateRecurring(f.db, f.a.id, f.r.id, { ...f.input, nextDate: '2027-02-28', amount: 200 })
  runDue(f.db, '2027-03-31')
  expect(dates(f)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31'])
})
test('deleting the schedule keeps recorded transactions', () => {
  const f = fixture()
  runDue(f.db, '2027-01-31')
  removeRecurring(f.db, f.a.id, f.r.id)
  expect(dates(f)).toEqual(['2027-01-31'])
})
test('schedules are private and can be run for one user', () => {
  const f = fixture()
  expect(listRecurring(f.db, f.b.id)).toEqual([])
  expectStatus(404, () => createRecurring(f.db, f.b.id, f.input))
  expectStatus(404, () => updateRecurring(f.db, f.b.id, f.r.id, f.input))
  expectStatus(404, () => removeRecurring(f.db, f.b.id, f.r.id))
  expect(runDue(f.db, '2027-01-31', f.b.id)).toBe(0)
})
test('resuming a paused schedule skips the paused period', () => {
  const f = fixture()
  updateRecurring(f.db, f.a.id, f.r.id, { ...f.input, active: false }, '2027-02-01')
  expect(updateRecurring(f.db, f.a.id, f.r.id, f.input, '2027-04-10').nextDate).toBe('2027-04-30')
})
test('an automatically recorded transaction can be moved onto another recorded date', () => {
  const f = fixture()
  runDue(f.db, '2027-02-28')
  const t = listTransactions(f.db, f.a.id, {}).items[0]!
  updateTransaction(f.db, f.a.id, t.id, { type: 'expense', amount: 100, date: '2027-01-31', note: '', walletId: f.a.bank, categoryId: f.a.food })
  expect(dates(f)).toEqual(['2027-01-31', '2027-01-31'])
})
test.each(['weekly', 'daily'] as const)('switching from %s to monthly follows the current next date', (frequency) => {
  const f = fixture({ frequency })
  runDue(f.db, '2027-01-31')
  const nextDate = listRecurring(f.db, f.a.id)[0]!.nextDate
  updateRecurring(f.db, f.a.id, f.r.id, { ...f.input, frequency: 'monthly', nextDate })
  runDue(f.db, '2027-03-15')
  expect(dates(f)).toEqual(['2027-01-31', nextDate, nextDate.replace('-02-', '-03-')])
})
