import { expect, test } from 'vitest'
import { createTransaction } from '../../server/services/transactions'
import { createWallet, listWallets, removeWallet, updateWallet } from '../../server/services/wallets'
import { expectStatus, setup } from './helpers'

const balance = (db: any, user: number, id: number) => listWallets(db, user).find((w) => w.id === id)!.balance
const base = { date: '2027-01-10', note: '' }

test('balance reflects income, expense and transfers', () => {
  const { db, a } = setup()
  createTransaction(db, a.id, { ...base, type: 'income', amount: 500_000, walletId: a.bank, categoryId: a.salary })
  createTransaction(db, a.id, { ...base, type: 'expense', amount: 200_000, walletId: a.bank, categoryId: a.food })
  createTransaction(db, a.id, { ...base, type: 'transfer', amount: 300_000, walletId: a.bank, toWalletId: a.ewallet })
  expect(balance(db, a.id, a.bank)).toBe(1_000_000)
  expect(balance(db, a.id, a.ewallet)).toBe(300_000)
})
test('a wallet with history cannot be deleted, an unused one can', () => {
  const { db, a } = setup()
  createTransaction(db, a.id, { ...base, type: 'transfer', amount: 1, walletId: a.bank, toWalletId: a.ewallet })
  expectStatus(409, () => removeWallet(db, a.id, a.ewallet))
  const w = createWallet(db, a.id, { name: 'Kosong', type: 'cash', initialBalance: 0 })
  removeWallet(db, a.id, w.id)
  expect(listWallets(db, a.id).some((x) => x.id === w.id)).toBe(false)
})
test('wallets are private and names unique per user', () => {
  const { db, a, b } = setup()
  const input = { name: 'Baru', type: 'cash' as const, initialBalance: 0, archived: false }
  expectStatus(404, () => updateWallet(db, b.id, a.bank, input))
  expectStatus(404, () => removeWallet(db, b.id, a.bank))
  expectStatus(409, () => createWallet(db, a.id, { ...input, name: 'Bank Uji' }))
})
