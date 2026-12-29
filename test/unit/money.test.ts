import { expect, test } from 'vitest'
import { formatRupiah, parseRupiah, readTypedAmount } from '#shared/money'

test('parses Indonesian-formatted amounts', () => {
  expect(parseRupiah('Rp 1.500.000')).toBe(1500000)
  expect(parseRupiah('25000')).toBe(25000)
  expect(parseRupiah('1.500,00')).toBe(1500)
})
test.each(['abc', '', '1.5', '10,55', '-5', '12.34.567'])('rejects ambiguous or invalid amount %j', (s) => {
  expect(parseRupiah(s)).toBeNull()
})
test('formats rupiah without decimals', () => {
  expect(formatRupiah(1500000).replace(/\s/g, ' ')).toBe('Rp 1.500.000')
  expect(formatRupiah(-2000).replace(/\s/g, ' ')).toBe('-Rp 2.000')
})
test.each([
  ['Rp 1.500.000,00', true, 1_500_000, ',00'],
  ['25,5', false, 25, ',5'],
  ['25,', false, 25, ','],
  ['1.500.00', false, 150_000, ''],
  ['1,500,000', true, 1_500_000, ''],
  ['1500.00', true, 1500, ''],
  ['1,500.00', true, 1500, ''],
  ['Rp', false, null, ''],
])('typed amount %j (pasted: %s) reads as %s', (text, pasted, value, decimals) => {
  expect(readTypedAmount(text, pasted)).toEqual({ value, decimals })
})
