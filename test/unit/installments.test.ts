import { expect, test } from 'vitest'
import { installments } from '#shared/installments'

const plan = (amount: number, tenor: number, paid = 0, dueDate: string | null = '2027-01-31') => installments({ amount, tenor, paid, dueDate })

test('bills monthly on the same day, falling back to the last day of short months', () => {
  expect(plan(60_000, 4).map((i) => i.dueDate)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  expect(plan(60_000, 6).map((i) => i.amount)).toEqual(Array(6).fill(10_000))
})
test('an uneven total uses whole rupiah and puts the difference in the last bill', () => {
  const amounts = plan(100_000_000, 6).map((i) => i.amount)
  expect(amounts).toEqual([16_666_600, 16_666_600, 16_666_600, 16_666_600, 16_666_600, 16_667_000])
  expect(plan(60_300, 6).map((i) => i.amount)).toEqual(Array(6).fill(10_050))
  for (const [amount, tenor] of [[7, 3], [395_115_772, 7], [101, 360], [5, 5]] as const) {
    const parts = plan(amount, tenor).map((i) => i.amount)
    expect(parts.reduce((s, n) => s + n, 0)).toBe(amount)
    expect(Math.min(...parts)).toBeGreaterThanOrEqual(0)
  }
})
test('payments settle the oldest bills first', () => {
  expect(plan(60_000, 3, 25_000).map((i) => i.paid)).toEqual([20_000, 5_000, 0])
  expect(plan(60_000, 3, 60_000).every((i) => i.paid === i.amount)).toBe(true)
})
test('without a due date there is no schedule', () => {
  expect(plan(60_000, 1, 0, null)).toEqual([])
  expect(plan(60_000, 1)).toEqual([{ number: 1, dueDate: '2027-01-31', amount: 60_000, paid: 0 }])
})
