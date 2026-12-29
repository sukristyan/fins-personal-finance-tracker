import { expect, test } from 'vitest'
import { createTransaction, listTransactions, removeTransaction, updateTransaction } from '../../server/services/transactions'
import { expectStatus, setup } from './helpers'

const base = { date: '2027-01-10', note: '' }

test('refuses invalid combinations', () => {
  const { db, a } = setup()
  expectStatus(422, () => createTransaction(db, a.id, { ...base, type: 'transfer', amount: 1, walletId: a.bank, toWalletId: a.bank }))
  expectStatus(422, () => createTransaction(db, a.id, { ...base, type: 'expense', amount: 1, walletId: a.bank, categoryId: a.salary }))
})
test('cannot reference another user\'s wallet or category', () => {
  const { db, a, b } = setup()
  expectStatus(404, () => createTransaction(db, b.id, { ...base, type: 'expense', amount: 1, walletId: a.bank, categoryId: b.food }))
  expectStatus(404, () => createTransaction(db, b.id, { ...base, type: 'expense', amount: 1, walletId: b.bank, categoryId: a.food }))
  expectStatus(404, () => createTransaction(db, b.id, { ...base, type: 'transfer', amount: 1, walletId: b.bank, toWalletId: a.bank }))
})
test('another user cannot see, change or delete a transaction', () => {
  const { db, a, b } = setup()
  const t = createTransaction(db, a.id, { ...base, type: 'expense', amount: 5, walletId: a.bank, categoryId: a.food })
  expect(listTransactions(db, b.id, {}).total).toBe(0)
  expectStatus(404, () => updateTransaction(db, b.id, t.id, { ...base, type: 'expense', amount: 9, walletId: b.bank, categoryId: b.food }))
  expectStatus(404, () => removeTransaction(db, b.id, t.id))
  expect(listTransactions(db, a.id, {}).items[0]).toMatchObject({ amount: 5, walletName: 'Bank Uji', categoryName: 'Makan Uji' })
})
test('a transaction can change from expense to transfer', () => {
  const { db, a } = setup()
  const t = createTransaction(db, a.id, { ...base, type: 'expense', amount: 5, walletId: a.bank, categoryId: a.food })
  expect(updateTransaction(db, a.id, t.id, { ...base, type: 'transfer', amount: 7, walletId: a.bank, toWalletId: a.ewallet }))
    .toMatchObject({ type: 'transfer', amount: 7, categoryId: null, toWalletName: 'E-Wallet Uji' })
})
test('filters, searches literally, sorts newest first and pages', () => {
  const { db, a } = setup()
  const add = (date: string, note: string) =>
    createTransaction(db, a.id, { type: 'expense', amount: 1, date, note, walletId: a.bank, categoryId: a.food })
  add('2027-01-01', 'diskon 50%')
  add('2027-01-03', 'kopi')
  add('2027-01-02', 'nasi')
  createTransaction(db, a.id, { ...base, type: 'transfer', amount: 1, walletId: a.bank, toWalletId: a.ewallet })
  expect(listTransactions(db, a.id, { q: '%' }).items.map((t) => t.note)).toEqual(['diskon 50%'])
  expect(listTransactions(db, a.id, { type: 'expense' }).items.map((t) => t.note)).toEqual(['kopi', 'nasi', 'diskon 50%'])
  expect(listTransactions(db, a.id, { from: '2027-01-02', to: '2027-01-03' }).total).toBe(2)
  expect(listTransactions(db, a.id, { walletId: a.ewallet }).total).toBe(1)
  expect(listTransactions(db, a.id, { categoryId: a.food, page: 2, perPage: 2 })).toMatchObject({ total: 3, items: [{ note: 'diskon 50%' }] })
})
