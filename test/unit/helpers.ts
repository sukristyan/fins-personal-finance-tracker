import { expect } from 'vitest'
import { createDb, type Db } from '../../server/db'
import { register } from '../../server/services/auth'
import { createCategory } from '../../server/services/categories'
import { createWallet } from '../../server/services/wallets'

export function setup() {
  const db = createDb(':memory:')
  return { db, a: account(db, 'a@x.id'), b: account(db, 'b@x.id') }
}

export function account(db: Db, email: string) {
  const id = register(db, { name: 'Tes', email, password: 'rahasia123' }).id
  return {
    id,
    bank: createWallet(db, id, { name: 'Bank Uji', type: 'bank', initialBalance: 1_000_000 }).id,
    ewallet: createWallet(db, id, { name: 'E-Wallet Uji', type: 'ewallet', initialBalance: 0 }).id,
    salary: createCategory(db, id, { name: 'Gaji Uji', type: 'income', color: '#2a78d6' }).id,
    food: createCategory(db, id, { name: 'Makan Uji', type: 'expense', color: '#eb6834' }).id,
  }
}

export function expectStatus(status: number, fn: () => unknown) {
  let caught: unknown
  try {
    fn()
  } catch (e) {
    caught = e
  }
  expect(caught).toMatchObject({ status })
}
