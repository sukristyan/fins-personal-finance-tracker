import { expect, test } from 'vitest'
import { formatRupiah, parseRupiah, readTypedAmount, toRupiah } from '#shared/money'

// Semua jumlah disimpan dalam sen.
test.each([
  ['Rp 1.500.000', 150_000_000], ['25000', 2_500_000], ['1.500,00', 150_000], ['1.500', 150_000],
  ['3951157.72', 395_115_772], ['3.951.157,72', 395_115_772], ['Rp 10,5', 1050], ['1.5', 150], ['0,07', 7],
])('parses %j', (text, sen) => {
  expect(parseRupiah(text)).toBe(sen)
})
test.each(['abc', '', '-5', '12.34.567', '1,234', '1.234.5', '10,555', '1,500.72'])('rejects ambiguous or invalid amount %j', (s) => {
  expect(parseRupiah(s)).toBeNull()
})
test('shows decimals only when there are any', () => {
  const plain = (n: number) => formatRupiah(n).replace(/\s/g, ' ')
  expect(plain(150_000_000)).toBe('Rp 1.500.000')
  expect(plain(395_115_772)).toBe('Rp 3.951.157,72')
  expect(plain(1050)).toBe('Rp 10,50')
  expect(plain(-200_000)).toBe('-Rp 2.000')
})
test('converts sen to a plain rupiah number', () => {
  expect(toRupiah(395_115_772)).toBe(3951157.72)
})
test.each([
  ['3951157,72', false, 395_115_772, '3.951.157,72'],
  ['25,5', false, 2550, '25,5'],
  ['25,', false, 2500, '25,'],
  ['25,501', false, 2550, '25,50'],
  ['25,5,', false, 2550, '25,5'],
  ['0,5', false, 50, '0,5'],
  ['1.500.00', false, 15_000_000, '150.000'],
  ['Rp', false, null, ''],
  ['Rp 1.500.000,00', true, 150_000_000, '1.500.000,00'],
  ['3951157.72', true, 395_115_772, '3.951.157,72'],
  ['3,951,157.72', true, 395_115_772, '3.951.157,72'],
  ['1,500,000', true, 150_000_000, '1.500.000'],
])('typed amount %j (pasted: %s) reads as %s', (text, pasted, value, shown) => {
  expect(readTypedAmount(text, pasted)).toEqual({ value, text: shown })
})
