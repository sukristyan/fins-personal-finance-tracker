import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { $fetch, fetch, setup } from '@nuxt/test-utils/e2e'
import { afterAll, expect, test } from 'vitest'

const dir = mkdtempSync(join(tmpdir(), 'fins-e2e-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  browser: false,
  env: { FINS_DB_PATH: join(dir, 'test.db') },
})

async function call(cookie: string, method: string, path: string, body?: object, headers: Record<string, string> = {}) {
  const res = await fetch(path, {
    method, redirect: 'manual', body: body && JSON.stringify(body),
    headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
  })
  const text = await res.text()
  return { status: res.status, headers: res.headers, text, json: () => JSON.parse(text) }
}
async function account(email: string) {
  const res = await call('', 'POST', '/api/auth/register', { name: 'Tes', email, password: 'rahasia123' })
  expect(res.status).toBe(200)
  const set = res.headers.get('set-cookie')!
  expect(set).toMatch(/HttpOnly/i)
  expect(set).toMatch(/SameSite=Lax/i)
  const cookie = set.split(';')[0]!
  const wallets = (await call(cookie, 'GET', '/api/wallets')).json()
  const categories = (await call(cookie, 'GET', '/api/categories')).json()
  const input = { type: 'expense', amount: 25_000, date: '2026-12-01', note: 'kopi', walletId: wallets[0].id, categoryId: categories.find((c: any) => c.type === 'expense').id }
  return { cookie, input }
}

test('a new user records a transaction, sees it, and is locked out after logout', async () => {
  const { cookie, input } = await account('satu@x.id')
  expect((await call(cookie, 'POST', '/api/transactions', input)).status).toBe(200)
  expect((await call(cookie, 'GET', '/api/dashboard')).json()).toMatchObject({ totalBalance: -25_000, recent: [{ note: 'kopi' }] })
  const csv = await call(cookie, 'GET', '/api/export')
  expect(csv.headers.get('content-type')).toContain('text/csv')
  expect(csv.text).toContain('pengeluaran,25000,Tunai')
  for (const page of ['/', '/transaksi']) expect((await call(cookie, 'GET', page)).text).toContain('Ubah transaksi kopi')
  expect((await call(cookie, 'GET', '/laporan')).text).toContain('Pengeluaran per kategori')
  expect((await call(cookie, 'POST', '/api/auth/logout')).status).toBe(200)
  expect((await call(cookie, 'GET', '/api/dashboard')).status).toBe(401)
})

const resources = ['wallets', 'categories', 'transactions', 'goals', 'debts', 'recurring']
test.each([
  ...resources.flatMap((r) => [['GET', `/api/${r}`], ['POST', `/api/${r}`], ['PUT', `/api/${r}/1`], ['DELETE', `/api/${r}/1`]]),
  ['GET', '/api/budgets?month=2027-01'], ['PUT', '/api/budgets'], ['DELETE', '/api/budgets/1'],
  ['GET', '/api/goals/1/entries'], ['POST', '/api/goals/1/entries'], ['GET', '/api/debts/1/payments'], ['POST', '/api/debts/1/payments'],
  ['DELETE', '/api/goals/1/entries/1'], ['DELETE', '/api/debts/1/payments/1'], ['GET', '/api/dashboard'], ['GET', '/api/reports'], ['GET', '/api/export'], ['POST', '/api/import'],
  ['GET', '/api/auth/me'], ['PUT', '/api/auth/profile'], ['PUT', '/api/auth/password'],
])('%s %s needs a session', async (method, path) => {
  expect((await call('', method!, path!, method === 'GET' ? undefined : {})).status).toBe(401)
})

test('users cannot reach each other\'s transactions', async () => {
  const a = await account('a@x.id')
  const b = await account('b@x.id')
  const { id } = (await call(a.cookie, 'POST', '/api/transactions', a.input)).json()
  expect((await call(b.cookie, 'PUT', `/api/transactions/${id}`, b.input)).status).toBe(404)
  expect((await call(b.cookie, 'DELETE', `/api/transactions/${id}`)).status).toBe(404)
  expect((await call(b.cookie, 'POST', '/api/transactions', { ...b.input, walletId: a.input.walletId })).status).toBe(404)
  expect((await call(b.cookie, 'GET', '/api/transactions')).json().total).toBe(0)
})

test('rejects cross-site writes and explains invalid input in Indonesian', async () => {
  const { cookie, input } = await account('c@x.id')
  expect((await call(cookie, 'POST', '/api/transactions', input, { origin: 'https://jahat.example' })).status).toBe(403)
  const bad = await call(cookie, 'POST', '/api/transactions', { ...input, amount: 0 })
  expect(bad.status).toBe(422)
  expect(bad.json().message).toBe('Jumlah harus lebih dari 0')
})

test('repeated wrong passwords are throttled', async () => {
  await account('d@x.id')
  const attempt = () => call('', 'POST', '/api/auth/login', { email: 'd@x.id', password: 'salah' })
  for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401)
  expect((await attempt()).status).toBe(429)
})

test('pages redirect by session state', async () => {
  const res = await call('', 'GET', '/transaksi')
  expect(res.status).toBe(302)
  expect(res.headers.get('location')).toBe('/login')
  const { cookie } = await account('e@x.id')
  expect((await call(cookie, 'GET', '/login')).headers.get('location')).toBe('/')
  expect(await $fetch('/login')).toContain('Belum punya akun?')
})

test('the sidebar is open by default and stays collapsed once the user closes it', async () => {
  const { cookie } = await account('f@x.id')
  const open = (await call(cookie, 'GET', '/')).text
  expect(open).toContain('aria-label="Ciutkan sidebar"')
  const collapsed = (await call(`${cookie}; fins_sidebar=true`, 'GET', '/')).text
  expect(collapsed).toContain('aria-label="Buka sidebar"')
  expect(collapsed).toContain('title="Utang &amp; piutang"')
})
