import { expect, test } from 'vitest'
import { readShortcut, recordFromShortcut } from '../../server/services/shortcuts'
import { listTransactions } from '../../server/services/transactions'
import { expectStatus, setup } from './helpers'

test('a shortcut only needs an amount; the rest falls back to sensible choices', () => {
  const { db, a } = setup()
  const said = recordFromShortcut(db, a.id, { jumlah: 25000 }, '2026-12-31')
  expect(said).toBe('Tercatat: pengeluaran Rp 25.000, Pengeluaran lain. Saldo Tunai Rp -25.000.'.replace('Rp -25.000', '-Rp 25.000'))
  expect(listTransactions(db, a.id, {}).items).toMatchObject([{ type: 'expense', amount: 2_500_000, date: '2026-12-31', walletName: 'Tunai', categoryName: 'Pengeluaran lain', note: '' }])
})

test('names are matched without caring about case, and empty answers count as not given', () => {
  const { db, a } = setup()
  recordFromShortcut(db, a.id, { jumlah: '10.000', tipe: 'Pemasukan', dompet: 'bank uji', kategori: 'GAJI UJI', catatan: ' bonus ' }, '2026-12-31')
  recordFromShortcut(db, a.id, { jumlah: 5000, tipe: '', dompet: '', kategori: '', catatan: '' }, '2026-12-31')
  expect(listTransactions(db, a.id, {}).items).toMatchObject([
    { type: 'expense', walletName: 'Tunai' }, { type: 'income', amount: 1_000_000, walletName: 'Bank Uji', categoryName: 'Gaji Uji', note: 'bonus' },
  ])
})

test('a transfer names both wallets', () => {
  const { db, a } = setup()
  expect(recordFromShortcut(db, a.id, { jumlah: 2000, tipe: 'transfer', dompet: 'Bank Uji', ke: 'Tunai' }, '2026-12-31')).toContain('Saldo Bank Uji Rp 8.000, Tunai Rp 2.000')
  expectStatus(422, () => recordFromShortcut(db, a.id, { jumlah: 2000, tipe: 'transfer', dompet: 'Bank Uji' }, '2026-12-31'))
})

test.each([
  [25000, 2_500_000], [25000.5, 2_500_050], ['25000', 2_500_000], ['Rp25.000', 2_500_000], ['Rp\u00a025.000,50', 2_500_050],
  ['IDR 25,000.00', 2_500_000], ['1,250,000', 125_000_000], ['25000.5', 2_500_050],
])('amount %s from the keypad, Siri or Apple Pay is read as %i sen', (jumlah, sen) => {
  const { db, a } = setup()
  recordFromShortcut(db, a.id, { jumlah }, '2026-12-31')
  expect(listTransactions(db, a.id, {}).items[0]!.amount).toBe(sen)
})

test.each([[undefined], [''], ['dua puluh'], [0], [-5], ['$5.00'], ['12.34.56'], [NaN], [{}], [1e15], [10.123]])('amount %s is refused and nothing is saved', (jumlah) => {
  const { db, a } = setup()
  expectStatus(422, () => recordFromShortcut(db, a.id, { jumlah }, '2026-12-31'))
  expect(listTransactions(db, a.id, {}).total).toBe(0)
})

test('an unknown name lists the choices, never another user\'s', () => {
  const { db, a } = setup()
  expect(() => recordFromShortcut(db, a.id, { jumlah: 1, dompet: 'Entah' }, '2026-12-31')).toThrow(/"Entah" tidak ditemukan.*Tunai, Bank Uji/)
  expectStatus(422, () => recordFromShortcut(db, a.id, { jumlah: 1, tipe: 'hadiah' }, '2026-12-31'))
  expectStatus(422, () => recordFromShortcut(db, a.id, undefined, '2026-12-31'))
})

test('it can read out the balance and list names one per line', () => {
  const { db, a } = setup()
  recordFromShortcut(db, a.id, { jumlah: 1000 }, '2026-12-31')
  expect(readShortcut(db, a.id, undefined, '2026-12-31')).toBe('Total saldo Rp 9.000. Bulan ini masuk Rp 0, keluar Rp 1.000.')
  expect(readShortcut(db, a.id, 'dompet', '2026-12-31')).toBe('Tunai\nBank Uji\nE-Wallet Uji')
  expect(readShortcut(db, a.id, 'kategori', '2026-12-31').split('\n')).toContain('Makan Uji')
  expect(readShortcut(db, a.id, 'kategori', '2026-12-31').split('\n')).not.toContain('Gaji Uji')
  expect(readShortcut(db, a.id, 'kategori-pemasukan', '2026-12-31').split('\n')).toContain('Gaji Uji')
  expectStatus(422, () => readShortcut(db, a.id, 'rahasia', '2026-12-31'))
})
