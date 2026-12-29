import { expect, test } from 'vitest'
import { addPeriod, isValidDate, monthRange, shiftMonth, todayJakarta } from '#shared/dates'

test('monthly schedule on the 31st clamps to month end and returns to 31', () => {
  expect(addPeriod('2027-01-31', 'monthly', 31)).toBe('2027-02-28')
  expect(addPeriod('2027-02-28', 'monthly', 31)).toBe('2027-03-31')
  expect(addPeriod('2026-12-15', 'monthly', 15)).toBe('2027-01-15')
})
test('daily, weekly and yearly steps cross boundaries', () => {
  expect(addPeriod('2026-12-31', 'daily', 31)).toBe('2027-01-01')
  expect(addPeriod('2026-12-29', 'weekly', 29)).toBe('2027-01-05')
  expect(addPeriod('2028-02-29', 'yearly', 29)).toBe('2029-02-28')
})
test('today follows Jakarta time', () => {
  expect(todayJakarta(new Date('2026-12-31T18:00:00Z'))).toBe('2027-01-01')
})
test('month range covers the whole month', () => {
  expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
})
test('shifts months across years', () => {
  expect(shiftMonth('2027-01', -1)).toBe('2026-12')
})
test('rejects dates that do not exist', () => {
  expect(isValidDate('2027-02-29')).toBe(false)
  expect(isValidDate('2028-02-29')).toBe(true)
  expect(isValidDate('01/02/2027')).toBe(false)
})
test('rejects years far outside any real record', () => {
  expect(isValidDate('9999-12-31')).toBe(false)
  expect(isValidDate('0001-01-01')).toBe(false)
})
