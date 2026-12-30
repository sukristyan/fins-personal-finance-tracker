import { beforeEach, expect, test } from 'vitest'
import { defaultTemplates, renderTemplate, samples } from '../../shared/notifications'
import { notifyChannelSchema, notifyRuleSchema } from '../../shared/schemas'
import { addDebtPayment, createDebt } from '../../server/services/debts'
import {
  createChannel, createRule, listNotifications, removeChannel, removeRule, runReminders, testChannel, updateChannel, updateRule,
} from '../../server/services/notifications'
import { createRecurring, runDue } from '../../server/services/recurring'
import { expectStatus, setup } from './helpers'

type Sent = { url: string; headers: Record<string, string>; body: any }
let s: ReturnType<typeof setup>
let sent: Sent[]
let reply: () => Response
const post = (async (url: string, init: RequestInit) => {
  const text = String(init.body)
  sent.push({ url, headers: init.headers as Record<string, string>, body: text.startsWith('{') ? JSON.parse(text) : text })
  return reply()
}) as unknown as typeof fetch
beforeEach(() => {
  s = setup()
  sent = []
  reply = () => Response.json({ ok: true, status: 200 })
})

const slackUrl = 'https://hooks.slack.com/services/T000/B000/rahasiaslack'
const botToken = `123456789:${'A'.repeat(35)}`
const channel = (input: object = {}, uid = s.a.id) =>
  createChannel(s.db, uid, notifyChannelSchema.parse({ name: 'Slack', type: 'slack', secret: slackUrl, ...input })).id
const rule = (input: { channelIds?: number[]; [key: string]: unknown } = {}, uid = s.a.id) =>
  createRule(s.db, uid, notifyRuleSchema.parse({ kind: 'debt', days: [3, 1], hour: 8, ...input, channelIds: input.channelIds ?? [channel({}, uid)] })).id
const at = (day: string, time = '08:00') => new Date(`${day}T${time}:00+07:00`)
const run = (day: string, time?: string) => runReminders(s.db, at(day, time), post)
const debt = (input: object = {}) => createDebt(s.db, s.a.id, { kind: 'debt', person: 'Budi', amount: 60_000_000, dueDate: '2027-01-10', tenor: 6, note: '', ...input })
const recurring = (input: object = {}) => createRecurring(s.db, s.a.id, {
  type: 'expense', amount: 35_000_072, walletId: s.a.bank, categoryId: s.a.food, note: 'Internet', frequency: 'monthly', nextDate: '2027-01-10', endDate: null, active: true, ...input,
})

test('reminds on each chosen day before a debt is due, once, not earlier than the chosen hour', async () => {
  debt()
  rule()
  await run('2027-01-06', '12:00')
  await run('2027-01-07', '07:59')
  expect(sent).toHaveLength(0)
  await run('2027-01-07')
  await run('2027-01-07', '20:00')
  expect(sent).toHaveLength(1)
  expect(sent[0]!.url).toBe(slackUrl)
  expect(sent[0]!.body.text).toContain('Budi jatuh tempo 3 hari lagi (10 Jan 2027)')
  expect(sent[0]!.body.text).toContain('Rp 100.000 (tagihan ke-1 dari 6)')
  await run('2027-01-08')
  await run('2027-01-09')
  expect(sent.map((x) => x.body.text)[1]).toContain('besok')
  expect(sent).toHaveLength(2)
})
test('paid bills and other kinds are not reminded', async () => {
  const d = debt()
  debt({ kind: 'receivable', person: 'Siti' })
  addDebtPayment(s.db, s.a.id, d.id, { amount: 10_000_000, date: '2027-01-01' })
  rule()
  await run('2027-01-07')
  expect(sent).toHaveLength(0)
  await run('2027-02-07')
  expect(sent[0]!.body.text).toContain('tagihan ke-2 dari 6')
})
test('recurring bills are reminded before and on the day itself, even though they are recorded automatically', async () => {
  recurring()
  recurring({ type: 'income', categoryId: s.a.salary, note: 'Gaji' })
  rule({ kind: 'bill', days: [1, 0] })
  await run('2027-01-09')
  runDue(s.db, '2027-01-10')
  await run('2027-01-10')
  expect(sent.map((x) => x.body.text)).toEqual([expect.stringContaining('Internet jatuh tempo besok'), expect.stringContaining('Internet jatuh tempo hari ini')])
  expect(sent[0]!.body.text).toContain('Rp 350.000,72')
})
test('stopped or ended schedules and short periods are handled', async () => {
  recurring({ active: false })
  recurring({ note: 'Habis', nextDate: '2027-01-10', endDate: '2027-01-09' })
  recurring({ note: 'Harian', frequency: 'daily', nextDate: '2027-01-08' })
  rule({ kind: 'bill', days: [3] })
  await run('2027-01-07')
  expect(sent).toHaveLength(1)
  expect(sent[0]!.body.text).toContain('Harian')
})

test('a custom template is used and unknown variables are refused', async () => {
  debt({ note: 'cicilan motor' })
  rule({ days: [0], template: 'Woy bayar {nama} {jumlah} {hari}! {catatan}' })
  await run('2027-01-10')
  expect(sent[0]!.body.text).toBe('Woy bayar Budi Rp 100.000 hari ini! cicilan motor')
  expect(() => notifyRuleSchema.parse({ kind: 'debt', days: [1], hour: 8, channelIds: [1], template: 'Halo {dompet}' })).toThrow(/{dompet}/)
})
test('built-in templates only use variables that exist for their kind', () => {
  for (const kind of Object.keys(defaultTemplates) as (keyof typeof defaultTemplates)[]) {
    expect(renderTemplate(defaultTemplates[kind], samples[kind])).not.toMatch(/[{}]|undefined/)
  }
})
test('text taken from the data is not expanded as a template', () => {
  expect(renderTemplate('{nama} {jumlah}', { nama: '{jumlah}', jumlah: '$& Rp 1' })).toBe('{jumlah} $& Rp 1')
})

test('WhatsApp goes through Wangsaf to every number, one per line', async () => {
  debt()
  const wa = channel({ name: 'WA', type: 'whatsapp', secret: 'kunci-perangkat', recipients: '0812-3456-7890\n+62 813 1111 2222\n\n6281234567890\n120363041234567890@g.us' })
  rule({ channelIds: [wa], days: [3] })
  await run('2027-01-07')
  expect(sent.map((x) => x.url)).toEqual(Array(3).fill('https://api.wangsaf.com/v1/chat/send-text'))
  expect(sent.map((x) => x.body.target)).toEqual(['6281234567890@s.whatsapp.net', '6281311112222@s.whatsapp.net', '120363041234567890@g.us'])
  expect(sent[0]!.headers['Api-Key']).toBe('kunci-perangkat')
  expect(sent[0]!.body.message).toContain('Budi')
})
test('Wangsaf answers a bad key with HTTP 200, which still counts as a failure', async () => {
  const wa = channel({ type: 'whatsapp', secret: 'kunci-salah', recipients: '081234567890' })
  reply = () => Response.json({ status: 401, message: 'Unauthorized' })
  const [result] = await testChannel(s.db, s.a.id, wa, post)
  expect(result).toMatchObject({ recipient: '6281234567890', error: expect.stringContaining('API key') })
})
test('each other channel gets the request its service expects', async () => {
  const send = async (input: object) => { sent = []; await testChannel(s.db, s.a.id, channel(input), post); return sent }
  const telegram = await send({ type: 'telegram', secret: botToken, recipients: '12345678\n-1001234567890\n@kanalku' })
  expect(telegram.map((x) => [x.url, x.body.chat_id])).toEqual(['12345678', '-1001234567890', '@kanalku'].map((id) => [`https://api.telegram.org/bot${botToken}/sendMessage`, id]))
  const [discord] = await send({ type: 'discord', secret: 'https://discord.com/api/webhooks/123/abc-DEF' })
  expect(discord!.body).toMatchObject({ content: expect.stringContaining('Fins'), allowed_mentions: { parse: [] } })
  const [chat] = await send({ type: 'google_chat', secret: 'https://chat.googleapis.com/v1/spaces/AAA/messages?key=k&token=t' })
  expect(chat!.body.text).toContain('Fins')
  const ntfy = await send({ type: 'ntfy', secret: '', recipients: 'fins-galih-x1' })
  expect(ntfy[0]).toMatchObject({ url: 'https://ntfy.sh/fins-galih-x1', body: expect.stringContaining('Fins') })
})
test('names cannot trigger Slack mentions', async () => {
  debt({ person: '<!channel> & co' })
  rule({ days: [3] })
  await run('2027-01-07')
  expect(sent[0]!.body.text).toContain('&lt;!channel&gt; &amp; co')
})

test('only the real services can be addressed, and recipients must make sense', () => {
  const bad = (input: object) => expect(() => notifyChannelSchema.parse({ name: 'X', ...input })).toThrow()
  bad({ type: 'slack', secret: 'http://169.254.169.254/latest' })
  bad({ type: 'slack', secret: 'https://hooks.slack.com.jahat.id/services/a/b/c' })
  bad({ type: 'discord', secret: 'https://jahat.id/api/webhooks/1/a' })
  bad({ type: 'telegram', secret: '../../x', recipients: '12345' })
  bad({ type: 'telegram', secret: botToken, recipients: '' })
  bad({ type: 'whatsapp', secret: 'kunci-perangkat', recipients: 'bukan nomor' })
  bad({ type: 'whatsapp', secret: 'kunci\r\nX: y', recipients: '081234567890' })
  bad({ type: 'whatsapp', secret: 'kunci-perangkat', recipients: Array.from({ length: 21 }, (_, i) => `0812345678${10 + i}`).join('\n') })
  bad({ type: 'ntfy', recipients: '../admin' })
})

test('secrets are never returned, and stay in place when an edit leaves them empty', async () => {
  const id = channel()
  updateChannel(s.db, s.a.id, id, { name: 'Baru', secret: '', recipients: '', active: true })
  const list = listNotifications(s.db, s.a.id)
  expect(JSON.stringify(list)).not.toContain('rahasiaslack')
  expect(list.channels[0]).toMatchObject({ name: 'Baru', type: 'slack', secretHint: '…lack' })
  await testChannel(s.db, s.a.id, id, post)
  expect(sent[0]!.url).toBe(slackUrl)
  expectStatus(422, () => updateChannel(s.db, s.a.id, id, { name: 'Baru', secret: 'https://jahat.id', recipients: '', active: true }))
})
test('a failed send is retried later the same day, a limited number of times, without resending to those who got it', async () => {
  debt()
  rule({ days: [3], channelIds: [channel({ type: 'telegram', secret: botToken, recipients: '11111\n22222' })] })
  let n = 0
  reply = () => (++n === 1 ? Response.json({ ok: true }) : Response.json({ ok: false, description: 'chat not found' }, { status: 400 }))
  await run('2027-01-07', '08:00')
  await run('2027-01-07', '08:05')
  expect(sent.map((x) => x.body.chat_id)).toEqual(['11111', '22222'])
  expect(listNotifications(s.db, s.a.id).log).toMatchObject([{ recipient: '22222', ok: false, error: expect.stringContaining('chat not found') }, { recipient: '11111', ok: true, error: '' }])
  for (let h = 9; h < 24; h++) await run('2027-01-07', `${String(h).padStart(2, '0')}:00`)
  expect(sent.filter((x) => x.body.chat_id === '22222')).toHaveLength(5)
  expect(sent.filter((x) => x.body.chat_id === '11111')).toHaveLength(1)
})
test('a network error does not stop other reminders or leak the secret', async () => {
  debt()
  rule({ days: [3], channelIds: [channel({ type: 'telegram', secret: botToken, recipients: '11111\n22222' })] })
  let n = 0
  reply = () => { if (++n === 1) throw new TypeError(`gagal https://api.telegram.org/bot${botToken}`); return Response.json({ ok: true }) }
  await run('2027-01-07')
  const { log } = listNotifications(s.db, s.a.id)
  expect(log.map((l) => l.ok)).toEqual([true, false])
  expect(JSON.stringify(log)).not.toContain(botToken)
})

test('paused rules and channels stay silent', async () => {
  debt()
  const c = channel()
  const id = rule({ days: [3], channelIds: [c] })
  const off = { kind: 'debt' as const, days: [3], hour: 8, channelIds: [c], template: '', active: false }
  updateRule(s.db, s.a.id, id, off)
  await run('2027-01-07')
  updateRule(s.db, s.a.id, id, { ...off, active: true })
  updateChannel(s.db, s.a.id, c, { name: 'Slack', secret: '', recipients: '', active: false })
  await run('2027-01-07')
  expect(sent).toHaveLength(0)
})
test('another user\'s channels, rules and debts are out of reach', async () => {
  debt()
  const c = channel()
  const id = rule({ channelIds: [c] })
  const input = { kind: 'debt' as const, days: [3], hour: 8, channelIds: [c], template: '', active: true }
  expectStatus(404, () => createRule(s.db, s.b.id, input))
  expectStatus(404, () => updateRule(s.db, s.b.id, id, input))
  expectStatus(404, () => removeRule(s.db, s.b.id, id))
  expectStatus(404, () => removeChannel(s.db, s.b.id, c))
  await expect(testChannel(s.db, s.b.id, c, post)).rejects.toMatchObject({ status: 404 })
  expect(listNotifications(s.db, s.b.id)).toEqual({ channels: [], rules: [], log: [] })
  removeRule(s.db, s.a.id, id)
  rule({}, s.b.id)
  await run('2027-01-07')
  expect(sent).toHaveLength(0)
})
test('a channel still used by a rule is not removed silently', () => {
  const c = channel()
  const id = rule({ channelIds: [c] })
  expectStatus(409, () => removeChannel(s.db, s.a.id, c))
  removeRule(s.db, s.a.id, id)
  removeChannel(s.db, s.a.id, c)
  expect(listNotifications(s.db, s.a.id).channels).toEqual([])
})
