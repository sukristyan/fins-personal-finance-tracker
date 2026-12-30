import { expect, test } from 'vitest'
import { exportCsv, importCsv } from '../../server/services/csv'
import { createTransaction, listTransactions } from '../../server/services/transactions'
import { setup } from './helpers'

const HEAD = 'tanggal,tipe,jumlah,dompet,dompet_tujuan,kategori,catatan'
const strip = (items: any[]) => items.map(({ type, amount, date, note, walletName, toWalletName, categoryName }) =>
  ({ type, amount, date, note, walletName, toWalletName, categoryName }))

test('an export can be imported by another user, notes intact', () => {
  const { db, a, b } = setup()
  const notes = ['koma, "kutip"\nbaris baru', '=1+1', "'kutip awal", '-5', '']
  for (const note of notes) {
    createTransaction(db, a.id, { type: 'expense', amount: 10, date: '2027-01-01', note, walletId: a.bank, categoryId: a.food })
  }
  createTransaction(db, a.id, { type: 'transfer', amount: 20, date: '2027-01-02', note: '', walletId: a.bank, toWalletId: a.ewallet })
  expect(importCsv(db, b.id, exportCsv(db, a.id, {}))).toEqual({ imported: 6 })
  expect(strip(listTransactions(db, b.id, {}).items)).toEqual(strip(listTransactions(db, a.id, {}).items))
})
test('formula-like notes are neutralised for spreadsheets', () => {
  const { db, a } = setup()
  createTransaction(db, a.id, { type: 'expense', amount: 10, date: '2027-01-01', note: '=1+1', walletId: a.bank, categoryId: a.food })
  expect(exportCsv(db, a.id, {})).toContain(",'=1+1")
})
test('reads Excel files with BOM, semicolons, CRLF and dotted amounts', () => {
  const { db, a } = setup()
  const csv = `\uFEFF${HEAD.replaceAll(',', ';')}\r\n2027-01-01;Pengeluaran;1.500.000;bank uji;;makan uji;Makan, siang\r\n\r\n`
  expect(importCsv(db, a.id, csv)).toEqual({ imported: 1 })
  expect(listTransactions(db, a.id, {}).items[0]).toMatchObject({ amount: 150_000_000, note: 'Makan, siang' })
})
test('one bad row cancels the whole import and names the row', () => {
  const { db, a } = setup()
  const csv = `${HEAD}\n2027-01-01,pengeluaran,100,Bank Uji,,Makan Uji,ok\n2027-01-02,pengeluaran,100,Tidak Ada,,Makan Uji,x`
  expect(() => importCsv(db, a.id, csv)).toThrow(/Baris 3.*Tidak Ada/)
  expect(listTransactions(db, a.id, {}).total).toBe(0)
})
test.each([
  ['2027-02-30,pengeluaran,100,Bank Uji,,Makan Uji,', /Baris 2.*[Tt]anggal/],
  ['2027-01-01,belanja,100,Bank Uji,,Makan Uji,', /Baris 2.*[Tt]ipe/],
  ['2027-01-01,pengeluaran,-100,Bank Uji,,Makan Uji,', /Baris 2.*[Jj]umlah/],
  ['2027-01-01,pengeluaran,100,Bank Uji,,Gaji Uji,', /Baris 2.*Gaji Uji/],
  ['2027-01-01,transfer,100,Bank Uji,Bank Uji,,', /Baris 2.*tujuan/],
  ['2027-01-01,pengeluaran,100,Bank Uji,,Makan Uji,"tak ditutup', /kutip/],
])('rejects %s', (row, message) => {
  const { db, a } = setup()
  expect(() => importCsv(db, a.id, `${HEAD}\n${row}`)).toThrow(message)
})
test('rejects wrong headers, empty files and too many rows', () => {
  const { db, a } = setup()
  expect(() => importCsv(db, a.id, 'a,b\n1,2')).toThrow(/[Kk]olom/)
  expect(() => importCsv(db, a.id, HEAD)).toThrow(/tidak berisi/)
  const row = '2027-01-01,pengeluaran,1,Bank Uji,,Makan Uji,'
  expect(() => importCsv(db, a.id, [HEAD, ...Array(5001).fill(row)].join('\n'))).toThrow(/5\.000/)
})
test('rejects a note cut by an unquoted comma instead of dropping text', () => {
  const { db, a } = setup()
  expect(() => importCsv(db, a.id, `${HEAD}\n2027-01-01,pengeluaran,100,Bank Uji,,Makan Uji,Makan siang, kopi`)).toThrow(/Baris 2.*kutip/)
  expect(importCsv(db, a.id, `${HEAD},\n2027-01-01,pengeluaran,100,Bank Uji,,Makan Uji,ok,,`.replace(`${HEAD},`, HEAD))).toEqual({ imported: 1 })
})

test('keeps decimals through export and import', () => {
  const { db, a } = setup()
  createTransaction(db, a.id, { type: 'expense', amount: 395_115_772, date: '2027-01-01', note: '', walletId: a.bank, categoryId: a.food })
  const csv = exportCsv(db, a.id, {})
  expect(csv).toContain(',3951157.72,')
  importCsv(db, a.id, csv)
  expect(listTransactions(db, a.id, {}).items.map((t) => t.amount)).toEqual([395_115_772, 395_115_772])
})
