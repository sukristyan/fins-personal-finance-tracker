import { execSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { $fetch, fetch, setup, url } from '@nuxt/test-utils/e2e'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { afterAll, expect, test } from 'vitest'
import { todayJakarta } from '#shared/dates'
import { version } from '../../package.json'
import { softAuthenticator } from '../unit/authenticator'

const dir = mkdtempSync(join(tmpdir(), 'fins-e2e-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  browser: false,
  env: { FINS_DB_PATH: join(dir, 'test.db'), FINS_TRUST_PROXY: '1' },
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
  const input = { type: 'expense', amount: 2_500_072, date: '2026-12-01', note: 'kopi', walletId: wallets[0].id, categoryId: categories.find((c: any) => c.type === 'expense').id }
  return { cookie, input }
}

test('a new user records a transaction, sees it, and is locked out after logout', async () => {
  const { cookie, input } = await account('satu@x.id')
  expect((await call(cookie, 'POST', '/api/transactions', input)).status).toBe(200)
  expect((await call(cookie, 'GET', '/api/dashboard')).json()).toMatchObject({ totalBalance: -2_500_072, recent: [{ note: 'kopi' }] })
  const csv = await call(cookie, 'GET', '/api/export')
  expect(csv.headers.get('content-type')).toContain('text/csv')
  expect(csv.text).toContain('pengeluaran,25000.72,Tunai')
  for (const page of ['/', '/transaksi']) {
    const html = (await call(cookie, 'GET', page)).text
    expect(html).toContain('Ubah transaksi kopi')
    expect(html).toMatch(/25\.000,72/)
  }
  expect((await call(cookie, 'GET', '/laporan')).text).toContain('Pengeluaran per kategori')
  expect((await call(cookie, 'POST', '/api/auth/logout')).status).toBe(200)
  expect((await call(cookie, 'GET', '/api/dashboard')).status).toBe(401)
})

test('an agent connects over MCP with a token until the token is revoked', async () => {
  const { cookie, input } = await account('mcp@x.id')
  const made = await call(cookie, 'POST', '/api/tokens', { name: 'Hermes', canWrite: true })
  expect(made.status).toBe(200)
  const { id, token } = made.json()
  const headers = { authorization: `Bearer ${token}` }
  const client = new Client({ name: 'tes', version: '1.0.0' })
  await client.connect(new StreamableHTTPClientTransport(new URL(url('/api/mcp')), { requestInit: { headers } }))
  expect((await client.listTools()).tools.length).toBeGreaterThan(15)
  const added = await client.callTool({ name: 'add_transaction', arguments: { type: 'expense', amount: 15_000, wallet: 'Tunai', category: 'Transportasi', note: 'ojek' } })
  expect(added.isError).toBeFalsy()
  expect((await call(cookie, 'GET', '/api/transactions')).json()).toMatchObject({ total: 1, items: [{ note: 'ojek', amount: 1_500_000 }] })

  // Token hanya untuk MCP, dan cookie sesi tidak berlaku di MCP.
  expect((await call('', 'GET', '/api/transactions', undefined, headers)).status).toBe(401)
  expect((await call('', 'POST', '/api/tokens', { name: 'x', canWrite: true }, headers)).status).toBe(401)
  const ping = { jsonrpc: '2.0', id: 1, method: 'ping' }
  const accept = { accept: 'application/json, text/event-stream' }
  expect((await call('', 'POST', '/api/mcp', ping, { ...accept, ...headers })).status).toBe(200)
  expect((await call(cookie, 'POST', '/api/mcp', ping, accept)).status).toBe(401)
  expect((await call('', 'GET', '/api/mcp', undefined, { ...accept, ...headers })).status).toBe(405)

  const other = await account('mcp2@x.id')
  expect((await call(other.cookie, 'DELETE', `/api/tokens/${id}`)).status).toBe(404)
  expect((await call(cookie, 'DELETE', `/api/tokens/${id}`)).status).toBe(200)
  expect((await call('', 'POST', '/api/mcp', ping, { ...accept, ...headers })).status).toBe(401)
  expect((await call(cookie, 'POST', '/api/transactions', input)).status).toBe(200)
})

const resources = ['wallets', 'categories', 'transactions', 'goals', 'investments', 'debts', 'recurring']
test.each([
  ...resources.flatMap((r) => [['GET', `/api/${r}`], ['POST', `/api/${r}`], ['PUT', `/api/${r}/1`], ['DELETE', `/api/${r}/1`]]),
  ['GET', '/api/budgets?month=2027-01'], ['PUT', '/api/budgets'], ['DELETE', '/api/budgets/1'],
  ['GET', '/api/goals/1/entries'], ['GET', '/api/investments/1/entries'], ['POST', '/api/investments/1/entries'], ['DELETE', '/api/investments/1/entries/1'], ['POST', '/api/goals/1/entries'], ['GET', '/api/debts/1/payments'], ['POST', '/api/debts/1/payments'],
  ['DELETE', '/api/goals/1/entries/1'], ['DELETE', '/api/debts/1/payments/1'], ['GET', '/api/dashboard'], ['GET', '/api/reports'], ['GET', '/api/export'], ['POST', '/api/import'],
  ['GET', '/api/auth/me'], ['GET', '/api/tokens'], ['POST', '/api/tokens'], ['DELETE', '/api/tokens/1'], ['POST', '/api/mcp'], ['PUT', '/api/auth/profile'], ['PUT', '/api/auth/password'],
  ['GET', '/api/auth/avatar'], ['PUT', '/api/auth/avatar'], ['DELETE', '/api/auth/avatar'],
  ['PUT', '/api/auth/lock'], ['DELETE', '/api/auth/lock'], ['POST', '/api/auth/lock'], ...['options', 'unlock-options', 'unlock'].map((r) => ['POST', `/api/auth/lock/${r}`]), ['GET', '/api/shortcuts'], ['POST', '/api/shortcuts'],
  ['GET', '/api/notifications'], ...['channels', 'rules'].flatMap((r) => [['POST', `/api/notifications/${r}`], ['PUT', `/api/notifications/${r}/1`], ['DELETE', `/api/notifications/${r}/1`]]), ['POST', '/api/notifications/channels/1/test'],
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

test('the sidebar shows the running version and commit', async () => {
  const { cookie } = await account('g@x.id')
  const commit = execSync('git rev-parse --short=7 HEAD').toString().trim()
  for (const extra of ['', '; fins_sidebar=true']) {
    expect((await call(cookie + extra, 'GET', '/')).text).toContain(`title="Versi ${version}, commit ${commit}"`)
  }
})

test('behind a proxy, one visitor\'s wrong passwords do not lock out another', async () => {
  await account('h@x.id')
  const attempt = (ip: string, password: string) => call('', 'POST', '/api/auth/login', { email: 'h@x.id', password }, { 'x-real-ip': ip })
  for (let i = 0; i < 10; i++) await attempt('203.0.113.5', 'salah')
  expect((await attempt('203.0.113.5', 'rahasia123')).status).toBe(429)
  expect((await attempt('203.0.113.6', 'rahasia123')).status).toBe(200)
})

test('the health check answers without a session', async () => {
  const res = await call('', 'GET', '/api/health')
  expect(res.status).toBe(200)
  expect(res.json()).toEqual({ ok: true })
})

test('a profile photo is uploaded, shown in the topbar, private to its owner, and removable', async () => {
  const { cookie } = await account('foto@x.id')
  const other = await account('foto2@x.id')
  const put = (body: Uint8Array<ArrayBuffer>, headers: Record<string, string> = {}) =>
    fetch('/api/auth/avatar', { method: 'PUT', headers: { cookie, 'content-type': 'image/jpeg', ...headers }, body })
  const photo = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 7])
  expect((await call(cookie, 'GET', '/')).text).not.toContain('/api/auth/avatar')

  const saved = await put(photo)
  expect(saved.status).toBe(200)
  const { avatar } = await saved.json() as { avatar: string }
  expect((await call(cookie, 'GET', '/')).text).toContain(`src="${avatar}"`)
  const got = await fetch(avatar, { headers: { cookie } })
  expect(got.headers.get('content-type')).toBe('image/jpeg')
  expect(got.headers.get('x-content-type-options')).toBe('nosniff')
  expect(got.headers.get('cache-control')).toContain('private')
  expect(new Uint8Array(await got.arrayBuffer())).toEqual(photo)
  expect((await call(other.cookie, 'GET', avatar)).status).toBe(404)

  expect((await put(photo, { origin: 'https://jahat.example' })).status).toBe(403)
  expect((await put(new Uint8Array([1, 2, 3]))).status).toBe(422)
  expect((await put(new Uint8Array(600 * 1024))).status).toBe(413)
  expect((await call(cookie, 'DELETE', '/api/auth/avatar')).json().avatar).toBeNull()
  expect((await call(cookie, 'GET', avatar)).status).toBe(404)
})

test('the app can be installed: manifest, icons, service worker and offline page are public', async () => {
  const html = await $fetch<string>('/login')
  expect(html).toContain('rel="manifest"')
  expect(html).toContain('rel="apple-touch-icon"')
  const res = await fetch('/manifest.webmanifest')
  expect(res.headers.get('content-type')).toContain('application/manifest+json')
  const manifest = await res.json() as { display: string; start_url: string; icons: { src: string; sizes: string; purpose?: string }[] }
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/' })
  expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true)
  for (const icon of [...manifest.icons, { src: '/icons/apple-touch-icon.png', sizes: '180x180' }]) {
    const file = Buffer.from(await (await fetch(icon.src)).arrayBuffer())
    expect(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`).toBe(icon.sizes)
  }
  expect((await fetch('/sw.js')).headers.get('content-type')).toContain('javascript')
  expect((await fetch('/offline.html')).status).toBe(200)
})

test('settings live in the account menu only', async () => {
  const { cookie } = await account('atur@x.id')
  const html = (await call(cookie, 'GET', '/')).text
  expect(html.match(/href="\/pengaturan"/g)).toHaveLength(1)
  expect(html.match(/<nav aria-label="Menu utama".*?<\/nav>/s)![0]).not.toContain('Pengaturan')
  expect(html).toMatch(/name="viewport" content="[^"]*maximum-scale=1, user-scalable=no/)
})

test('a locked phone gets no data until Face ID opens it, even after signing in again', async () => {
  const { cookie, input } = await account('kunci@x.id')
  await call(cookie, 'POST', '/api/transactions', { ...input, note: 'rahasia-dapur' })
  const origin = new URL(url('/')).origin, phone = softAuthenticator(origin), from = { origin }
  const { challenge, authenticatorSelection } = (await call(cookie, 'POST', '/api/auth/lock/options', {}, from)).json()
  expect(authenticatorSelection).toMatchObject({ authenticatorAttachment: 'platform', userVerification: 'required' })
  const on = await call(cookie, 'PUT', '/api/auth/lock', phone.create(challenge), from)
  expect(on.status).toBe(200)
  expect((await call(cookie, 'GET', '/api/transactions')).status).toBe(200)

  expect((await call(cookie, 'POST', '/api/auth/lock', {}, from)).json()).toEqual({ lock: 'locked' })
  for (const [method, path] of [['GET', '/api/transactions'], ['GET', '/api/export'], ['POST', '/api/tokens'], ['PUT', '/api/auth/password'], ['DELETE', '/api/auth/lock'], ['POST', '/api/auth/lock/options']]) {
    expect((await call(cookie, method!, path!, method === 'GET' ? undefined : {})).status, path).toBe(423)
  }
  const page = await call(cookie, 'GET', '/transaksi')
  expect(page.status).toBe(200)
  expect(page.text).not.toContain('rahasia-dapur')
  expect((await call(cookie, 'GET', '/api/auth/me')).json()).toMatchObject({ lock: 'locked' })

  const again = (await call(cookie, 'POST', '/api/auth/lock/unlock-options', {}, from)).json()
  expect(again.allowCredentials).toMatchObject([{ id: phone.id }])
  expect((await call(cookie, 'POST', '/api/auth/lock/unlock', phone.get(again.challenge), from)).status).toBe(200)
  expect((await call(cookie, 'GET', '/transaksi')).text).toContain('rahasia-dapur')

  const device = on.headers.get('set-cookie')!.split(';')[0]!
  expect(device).toMatch(/^fins_lock=/)
  await call(cookie, 'POST', '/api/auth/logout')
  const back = await call(device, 'POST', '/api/auth/login', { email: 'kunci@x.id', password: 'rahasia123' })
  expect((await call(back.headers.get('set-cookie')!.split(';')[0]!, 'GET', '/api/auth/me')).json()).toMatchObject({ lock: 'on' })
})

test('an iPhone shortcut records and reads back in plain text, within its token\'s rights', async () => {
  const { cookie } = await account('pintas@x.id')
  const headers = async (canWrite: boolean) => ({ authorization: `Bearer ${(await call(cookie, 'POST', '/api/tokens', { name: 'Pintasan', canWrite })).json().token}` })
  const write = await headers(true), read = await headers(false)
  const added = await call('', 'POST', '/api/shortcuts', { jumlah: '25000', catatan: 'kopi' }, write)
  expect(added.status).toBe(200)
  expect(added.headers.get('content-type')).toContain('text/plain')
  expect(added.text).toBe('Tercatat: pengeluaran Rp 25.000, Pengeluaran lain, kopi. Saldo Tunai -Rp 25.000.')
  const form = await fetch('/api/shortcuts', { method: 'POST', headers: write, body: new URLSearchParams({ jumlah: '1000', tipe: 'pemasukan' }) })
  expect(await form.text()).toContain('pemasukan Rp 1.000')
  expect((await call('', 'GET', '/api/shortcuts', undefined, read)).text).toContain('Total saldo -Rp 24.000.')
  expect((await call('', 'GET', '/api/shortcuts?isi=dompet', undefined, read)).text).toBe('Tunai')
  const denied = await call('', 'POST', '/api/shortcuts', { jumlah: 1 }, read)
  expect([denied.status, denied.text]).toEqual([403, 'Token ini hanya bisa membaca'])
  const bad = await call('', 'POST', '/api/shortcuts', { jumlah: 'banyak' }, write)
  expect([bad.status, bad.text]).toEqual([422, 'Jumlah tidak terbaca. Isi "jumlah" dengan angka rupiah, misalnya 25000.'])
  expect((await call(cookie, 'GET', '/api/shortcuts')).status).toBe(401)
})

test('on small screens every page is reachable from exactly one place', async () => {
  const { cookie } = await account('menu@x.id')
  const html = (await call(cookie, 'GET', '/dompet')).text
  const bottom = html.match(/<nav aria-label="Menu bawah".*?<\/nav>/s)![0]
  for (const label of ['Dashboard', 'Transaksi', 'Catat', 'Laporan', 'Lainnya']) expect(bottom).toContain(label)
  // Dompet ada di dalam "Lainnya", jadi tab itulah yang ditandai aktif.
  expect(bottom).toMatch(/aria-current="true"[^>]*>(?:(?!<\/button>).)*Lainnya/s)
  expect(html).toContain('aria-label="Ganti tema"')
})

test('a reminder is set up in the app and its page shows it without the secret', async () => {
  const { cookie } = await account('notif@x.id')
  const channel = await call(cookie, 'POST', '/api/notifications/channels', { name: 'WA Rumah', type: 'whatsapp', secret: 'kunci-rahasia', recipients: '081234567890\n081311112222' })
  expect(channel.status).toBe(200)
  expect(channel.text).not.toContain('kunci-rahasia')
  const channelIds = [channel.json().id]
  expect((await call(cookie, 'POST', '/api/notifications/rules', { kind: 'debt', days: [3, 1], hour: 8, channelIds })).status).toBe(200)
  const wrong = await call(cookie, 'POST', '/api/notifications/rules', { kind: 'debt', days: [], hour: 8, channelIds })
  expect([wrong.status, wrong.json().message]).toEqual([422, 'Pilih minimal satu hari'])
  const html = (await call(cookie, 'GET', '/notifikasi')).text
  expect(html).toContain('WA Rumah')
  expect(html).not.toContain('kunci-rahasia')
})

test('hiding amounts removes every figure from every page, until they are shown again', async () => {
  const { cookie, input } = await account('mata@x.id')
  const w = input.walletId
  const add = async (method: string, path: string, body: object) => expect((await call(cookie, method, path, body)).status).toBe(200)
  await add('POST', '/api/transactions', input)
  await add('PUT', '/api/budgets', { categoryId: input.categoryId, month: todayJakarta().slice(0, 7), amount: 10_000_000 })
  await add('POST', '/api/goals', { name: 'Darurat', targetAmount: 100_000_000, deadline: null })
  await add('POST', '/api/debts', { kind: 'debt', person: 'Koperasi', amount: 60_000_000, dueDate: '2027-01-10', tenor: 6, note: '' })
  await add('POST', '/api/investments', { name: 'Reksa dana', platform: 'Bibit', kind: 'mutual_fund', note: '', capital: 5_000_000, value: 6_000_000 })
  await add('POST', '/api/recurring', { type: 'expense', amount: 35_000_000, walletId: w, categoryId: input.categoryId, note: 'Internet', frequency: 'monthly', nextDate: '2099-01-05', endDate: null, active: true })
  const figure = /Rp[\s\u00a0]*\d|\d[\s\u00a0]*(?:rb|jt)\b/
  const read = async (path: string, hidden: boolean) => (await call(`${cookie}; fins_hidden=${hidden}`, 'GET', path)).text.replace(/<script.*?<\/script>/gs, '')
  for (const page of ['/', '/transaksi', '/dompet', '/budget', '/target', '/investasi', '/utang', '/berulang', '/laporan']) {
    const [shown, hidden] = await Promise.all([read(page, false), read(page, true)])
    expect(shown, page).toMatch(figure)
    expect(hidden.match(figure)?.[0], page).toBeUndefined()
    expect(hidden, page).toContain('Rp ••••••')
  }
  for (const page of ['/', '/dompet']) {
    expect(await read(page, false)).toContain('aria-label="Sembunyikan nominal"')
    expect(await read(page, true)).toContain('aria-label="Tampilkan nominal"')
  }
})

test('every page carries the copyright notice and a link to the source', async () => {
  const { cookie } = await account('hak@x.id')
  for (const [page, session] of [['/', cookie], ['/dompet', cookie], ['/login', ''], ['/register', '']] as const) {
    const footer = (await call(session, 'GET', page)).text.match(/<footer.*?<\/footer>/s)?.[0] ?? ''
    expect(footer, page).toContain('Copyright © 2026. Galih Sukristyan Saputra')
    expect(footer, page).toContain('href="https://github.com/sukristyan/fins-personal-finance-tracker"')
  }
})
