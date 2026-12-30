import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { expect, test } from 'vitest'
import { todayJakarta } from '../../shared/dates'
import { createDebt } from '../../server/services/debts'
import { createGoal } from '../../server/services/goals'
import { listTransactions } from '../../server/services/transactions'
import { createWallet, listWallets, updateWallet } from '../../server/services/wallets'
import { createMcpServer } from '../../server/services/mcp'
import { setup } from './helpers'

// Alat MCP memakai rupiah, sedangkan database menyimpan sen. Saldo awal Bank Uji di sini Rp1.000.000.
async function connect(canWrite = true) {
  const s = setup()
  for (const u of [s.a, s.b]) updateWallet(s.db, u.id, u.bank, { name: 'Bank Uji', type: 'bank', initialBalance: 100_000_000, archived: false })
  const open = async (id: number) => {
    const [near, far] = InMemoryTransport.createLinkedPair()
    await createMcpServer(s.db, { id, name: 'Tes', email: 'x@x.id' }, canWrite).connect(far)
    const client = new Client({ name: 'tes', version: '1.0.0' })
    await client.connect(near)
    const raw = async (name: string, args: object = {}) => {
      const r = await client.callTool({ name, arguments: { ...args } })
      return { error: !!r.isError, text: (r.content as { text: string }[])[0]!.text }
    }
    const ok = async (name: string, args: object = {}) => {
      const r = await raw(name, args)
      expect(r.error, r.text).toBe(false)
      return JSON.parse(r.text)
    }
    const fail = async (name: string, args: object = {}) => {
      const r = await raw(name, args)
      expect(r.error, r.text).toBe(true)
      return r.text
    }
    return { client, ok, fail }
  }
  return { ...s, ...(await open(s.a.id)), other: await open(s.b.id) }
}
const lunch = { type: 'expense', amount: 25_000, wallet: 'bank uji', category: 'makan uji', note: 'Makan siang' }

test('records an expense by wallet and category name, dated today by default', async () => {
  const { ok } = await connect()
  const r = await ok('add_transaction', lunch)
  expect(r.transaction).toMatchObject({ type: 'expense', amount: 25_000, walletName: 'Bank Uji', categoryName: 'Makan Uji', date: todayJakarta(), note: 'Makan siang' })
  expect(r.balances).toEqual([{ wallet: 'Bank Uji', balance: 975_000 }])
})

test('records a transfer between wallets', async () => {
  const { ok } = await connect()
  const r = await ok('add_transaction', { type: 'transfer', amount: 100_000, wallet: 'Bank Uji', to_wallet: 'E-Wallet Uji', date: '2026-12-01' })
  expect(r.balances).toEqual([{ wallet: 'Bank Uji', balance: 900_000 }, { wallet: 'E-Wallet Uji', balance: 100_000 }])
})

test('names that do not exist list the valid choices and save nothing', async () => {
  const { db, a, fail } = await connect()
  expect(await fail('add_transaction', { ...lunch, wallet: 'BCA' })).toMatch(/BCA.*Bank Uji/)
  expect(await fail('add_transaction', { ...lunch, category: 'Gaji Uji' })).toMatch(/Gaji Uji.*Makan Uji/)
  expect(await fail('add_transaction', { ...lunch, category: undefined })).toMatch(/Kategori/)
  expect(await fail('add_transaction', { ...lunch, type: 'transfer' })).toMatch(/Dompet tujuan/)
  await fail('add_transaction', { ...lunch, amount: 25.555 })
  await fail('add_transaction', { ...lunch, amount: 0 })
  await fail('add_transaction', { ...lunch, amount: '25.000' })
  await fail('add_transaction', { ...lunch, date: '2026-02-30' })
  expect(listTransactions(db, a.id, {}).total).toBe(0)
})

test('archived wallets are not used for new transactions but can still be filtered on', async () => {
  const { db, a, ok, fail } = await connect()
  await ok('add_transaction', lunch)
  updateWallet(db, a.id, a.bank, { name: 'Bank Uji', type: 'bank', initialBalance: 0, archived: true })
  expect(await fail('add_transaction', lunch)).toMatch(/"bank uji" tidak ditemukan. Pilihan: Tunai, E-Wallet Uji$/)
  expect((await ok('list_transactions', { wallet: 'Bank Uji' })).total).toBe(1)
})

test('changes only the given fields of a transaction, and deletes it', async () => {
  const { ok, fail } = await connect()
  const { transaction: { id } } = await ok('add_transaction', { ...lunch, date: '2026-12-01' })
  const { transaction } = await ok('update_transaction', { id, amount: 30_000 })
  expect(transaction).toMatchObject({ id, amount: 30_000, date: '2026-12-01', note: 'Makan siang', walletName: 'Bank Uji', categoryName: 'Makan Uji' })
  expect(await fail('update_transaction', { id, type: 'income' })).toMatch(/Kategori/)
  expect((await ok('update_transaction', { id, type: 'income', category: 'Gaji Uji' })).transaction.type).toBe('income')
  await ok('delete_transaction', { id })
  expect((await ok('list_transactions')).total).toBe(0)
})

test('edits a transaction whose wallet has since been archived', async () => {
  const { db, a, ok } = await connect()
  const { transaction: { id } } = await ok('add_transaction', lunch)
  updateWallet(db, a.id, a.bank, { name: 'Bank Uji', type: 'bank', initialBalance: 0, archived: true })
  expect((await ok('update_transaction', { id, note: 'Sarapan' })).transaction).toMatchObject({ note: 'Sarapan', walletName: 'Bank Uji' })
})

test('reads the summary, report and filtered transactions', async () => {
  const { ok, fail } = await connect()
  await ok('add_transaction', lunch)
  await ok('add_transaction', { type: 'income', amount: 500_000, wallet: 'Bank Uji', category: 'Gaji Uji' })
  const today = todayJakarta()
  expect(await ok('get_summary')).toMatchObject({ today, totalBalance: 1_475_000, month: { income: 500_000, expense: 25_000 } })
  expect(await ok('get_report', { from: today, to: today })).toMatchObject({ net: 475_000 })
  expect(await fail('get_report', { from: '2026-12-31', to: '2026-12-01' })).toMatch(/Tanggal awal/)
  expect(await ok('list_transactions', { category: 'makan uji', q: 'siang' })).toMatchObject({ total: 1, items: [{ note: 'Makan siang' }] })
})

test('manages wallets, categories, budgets, goals and debts', async () => {
  const { ok } = await connect()
  await ok('add_wallet', { name: 'BCA', type: 'bank', initial_balance: 50_000 })
  await ok('add_category', { name: 'Kopi', type: 'expense' })
  await ok('add_transaction', { type: 'expense', amount: 20_000, wallet: 'BCA', category: 'Kopi', date: '2026-12-05' })
  await ok('set_budget', { category: 'Kopi', amount: 100_000, month: '2026-12' })
  expect(await ok('list_budgets', { month: '2026-12' })).toMatchObject([{ categoryName: 'Kopi', spent: 20_000, percent: 20 }])
  const goal = await ok('add_goal', { name: 'Laptop', target_amount: 1_000_000 })
  expect(await ok('add_goal_entry', { goal_id: goal.id, amount: 250_000 })).toMatchObject({ saved: 250_000, percent: 25 })
  const debt = await ok('add_debt', { kind: 'receivable', person: 'Budi', amount: 80_000, due_date: '2027-01-10' })
  expect(await ok('add_debt_payment', { debt_id: debt.id, amount: 30_000 })).toMatchObject({ remaining: 50_000 })
  expect((await ok('list_wallets')).find((w: any) => w.name === 'BCA').balance).toBe(30_000)
})

test('never reaches another user\'s data', async () => {
  const { db, a, ok, other } = await connect()
  createWallet(db, a.id, { name: 'Rahasia', type: 'bank', initialBalance: 1 })
  const { transaction: { id } } = await ok('add_transaction', lunch)
  const goal = createGoal(db, a.id, { name: 'X', targetAmount: 10, deadline: null })
  const debt = createDebt(db, a.id, { kind: 'debt', person: 'X', amount: 10, dueDate: null, tenor: 1, note: '' })
  expect(await other.fail('add_transaction', { ...lunch, wallet: 'Rahasia' })).not.toContain('Tunai, Rahasia')
  await other.fail('update_transaction', { id, amount: 1 })
  await other.fail('delete_transaction', { id })
  await other.fail('add_goal_entry', { goal_id: goal.id, amount: 1 })
  await other.fail('add_debt_payment', { debt_id: debt.id, amount: 1 })
  expect((await other.ok('list_transactions')).total).toBe(0)
  expect(await other.ok('list_goals')).toEqual([])
  expect(listWallets(db, a.id).find((w) => w.id === a.bank)!.balance).toBe(97_500_000)
})

test('a read-only token is not offered any tool that writes', async () => {
  const { client, fail } = await connect(false)
  const { tools } = await client.listTools()
  expect(tools.map((t) => t.name).sort()).toEqual(['get_report', 'get_summary', 'list_budgets', 'list_categories', 'list_debts', 'list_goals', 'list_investments', 'list_recurring', 'list_transactions', 'list_wallets'])
  expect(tools.every((t) => t.annotations?.readOnlyHint)).toBe(true)
  await fail('add_transaction', lunch)
})

test('internal errors are not shown to the agent', async () => {
  const { db, fail } = await connect()
  db.exec('DROP TABLE goal_entries')
  expect(await fail('list_goals')).not.toMatch(/goal_entries|SQL/i)
})

test('accepts decimals and reports every amount in rupiah', async () => {
  const { db, a, ok } = await connect()
  const today = todayJakarta()
  const r = await ok('add_transaction', { ...lunch, amount: 3951.72 })
  expect(r).toMatchObject({ transaction: { amount: 3951.72 }, balances: [{ balance: 996_048.28 }] })
  expect(listTransactions(db, a.id, {}).items[0]!.amount).toBe(395_172)
  expect((await ok('update_transaction', { id: r.transaction.id, note: 'x' })).transaction.amount).toBe(3951.72)
  expect(await ok('list_transactions')).toMatchObject({ total: 1, items: [{ amount: 3951.72 }] })
  expect(await ok('get_report', { from: today, to: today })).toMatchObject({ expense: 3951.72, net: -3951.72, byCategory: [{ total: 3951.72 }], byMonth: [{ expense: 3951.72 }] })
  expect(await ok('set_budget', { category: 'Makan Uji', amount: 4000.5 })).toMatchObject({ amount: 4000.5, spent: 3951.72 })
  expect(await ok('get_summary')).toMatchObject({ totalBalance: 996_048.28, month: { expense: 3951.72 }, recent: [{ amount: 3951.72 }], budgetAlerts: [{ spent: 3951.72 }] })
  expect(await ok('add_wallet', { name: 'BCA', type: 'bank', initial_balance: -10.25 })).toMatchObject({ initialBalance: -10.25, balance: -10.25 })
  const goal = await ok('add_goal', { name: 'G', target_amount: 100.5 })
  expect(goal.targetAmount).toBe(100.5)
  expect(await ok('add_goal_entry', { goal_id: goal.id, amount: 50.25 })).toMatchObject({ saved: 50.25, percent: 50 })
  const debt = await ok('add_debt', { kind: 'debt', person: 'B', amount: 80.75 })
  expect(await ok('add_debt_payment', { debt_id: debt.id, amount: 0.5 })).toMatchObject({ amount: 80.75, paid: 0.5, remaining: 80.25 })
})

test('records a debt with a tenor and lists its bills in rupiah', async () => {
  const { ok, fail } = await connect()
  expect(await fail('add_debt', { kind: 'debt', person: 'Bank', amount: 600_000, tenor: 6 })).toMatch(/[Tt]anggal tagihan pertama/)
  const d = await ok('add_debt', { kind: 'debt', person: 'Bank', amount: 600_000, tenor: 6, due_date: '2027-01-10' })
  expect(d).toMatchObject({ tenor: 6, nextDue: '2027-01-10' })
  expect(d.installments[5]).toEqual({ number: 6, dueDate: '2027-06-10', amount: 100_000, paid: 0 })
})

test('tracks investments in rupiah without touching wallets', async () => {
  const { ok, fail } = await connect()
  const i = await ok('add_investment', { name: 'Reksa dana', platform: 'Bibit', kind: 'mutual_fund', capital: 1000.5, value: 1100.75 })
  expect(i).toMatchObject({ value: 1100.75, deposited: 1000.5, gain: 100.25 })
  expect(await ok('add_investment_entry', { investment_id: i.id, type: 'withdraw', amount: 100.75 })).toMatchObject({ value: 1000, withdrawn: 100.75 })
  expect(await ok('list_investments')).toMatchObject([{ platform: 'Bibit', value: 1000 }])
  expect(await ok('get_summary')).toMatchObject({ totalBalance: 1_000_000, totalInvestments: 1000 })
  await fail('add_investment_entry', { investment_id: i.id, type: 'withdraw', amount: 1000.01 })
})
