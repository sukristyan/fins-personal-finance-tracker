import { addDays, addPeriod, formatDate, hourJakarta, todayJakarta } from '#shared/dates'
import { formatRupiah } from '#shared/money'
import { channelSpecs, daysLeft, defaultTemplates, renderTemplate, type ChannelType, type ReminderKind } from '#shared/notifications'
import { notifyChannelSchema, type NotifyChannelInput, type NotifyChannelUpdate, type NotifyRuleInput } from '#shared/schemas'
import type { NotifyChannel, NotifyLog, NotifyOverview, NotifyRule } from '#shared/types'
import type { Db } from '../db'
import { AppError, validate } from '../utils/errors'
import { assertOwned, removeOwned } from './common'
import { listDebts } from './debts'
import { deliver } from './deliver'

interface ChannelRow { id: number; name: string; type: ChannelType; secret: string; recipients: string; active: number }
interface RuleRow { id: number; userId: number; kind: ReminderKind; days: string; hour: number; template: string; active: number }

const MAX_CHANNELS = 20
const MAX_RULES = 50
const MAX_ATTEMPTS = 5
const RETRY_AFTER = 15 * 60_000
const KEEP_LOG = 90 * 86_400_000

const channelColumns = 'id, name, type, secret, recipients, active'
const ruleColumns = 'id, user_id AS userId, kind, days, hour, template, active'
const targets = (c: ChannelRow) => (channelSpecs[c.type].recipient ? c.recipients.split('\n') : [''])
const ruleChannels = (db: Db, id: number) =>
  (db.prepare('SELECT channel_id AS id FROM notify_rule_channels WHERE rule_id = ? ORDER BY channel_id').all(id) as { id: number }[]).map((c) => c.id)

/** Rahasianya (API key, token, webhook) tidak pernah keluar dari server; cukup 4 huruf terakhir sebagai penanda. */
const presentChannel = ({ secret, active, ...c }: ChannelRow): NotifyChannel => ({ ...c, active: !!active, secretHint: secret ? `…${secret.slice(-4)}` : '' })
const presentRule = (db: Db, { userId: _u, days, active, ...r }: RuleRow): NotifyRule =>
  ({ ...r, days: days.split(',').map(Number), active: !!active, channelIds: ruleChannels(db, r.id) })

function getChannel(db: Db, userId: number, id: number): ChannelRow {
  assertOwned(db, userId, 'notify_channels', id)
  return db.prepare(`SELECT ${channelColumns} FROM notify_channels WHERE id = ?`).get(id) as ChannelRow
}
const getRule = (db: Db, id: number) => presentRule(db, db.prepare(`SELECT ${ruleColumns} FROM notify_rules WHERE id = ?`).get(id) as RuleRow)
function assertRoom(db: Db, userId: number, table: 'notify_channels' | 'notify_rules', max: number) {
  const { n } = db.prepare(`SELECT count(*) AS n FROM ${table} WHERE user_id = ?`).get(userId) as { n: number }
  if (n >= max) throw new AppError(422, `Maksimal ${max}`)
}

export function listNotifications(db: Db, userId: number): NotifyOverview {
  const all = <T>(sql: string) => db.prepare(sql).all(userId) as T[]
  return {
    channels: all<ChannelRow>(`SELECT ${channelColumns} FROM notify_channels WHERE user_id = ? ORDER BY id`).map(presentChannel),
    rules: all<RuleRow>(`SELECT ${ruleColumns} FROM notify_rules WHERE user_id = ? ORDER BY id`).map((r) => presentRule(db, r)),
    log: all<Omit<NotifyLog, 'ok'> & { ok: number }>(`SELECT l.id, l.title, c.name AS channelName, l.recipient, l.ok, l.error, l.at
      FROM notify_log l JOIN notify_channels c ON c.id = l.channel_id WHERE l.user_id = ? ORDER BY l.id DESC LIMIT 30`).map((l) => ({ ...l, ok: !!l.ok })),
  }
}

export function createChannel(db: Db, userId: number, input: NotifyChannelInput): NotifyChannel {
  assertRoom(db, userId, 'notify_channels', MAX_CHANNELS)
  const r = db.prepare('INSERT INTO notify_channels (user_id, name, type, secret, recipients, active) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, input.name, input.type, input.secret, input.recipients, input.active ? 1 : 0)
  return presentChannel(getChannel(db, userId, Number(r.lastInsertRowid)))
}
/** Jenis channel tidak bisa diganti. Rahasia yang dikosongkan berarti tetap memakai yang lama. */
export function updateChannel(db: Db, userId: number, id: number, input: NotifyChannelUpdate): NotifyChannel {
  const old = getChannel(db, userId, id)
  const next = validate(notifyChannelSchema, { ...input, type: old.type, secret: input.secret || old.secret })
  db.prepare('UPDATE notify_channels SET name = ?, secret = ?, recipients = ?, active = ? WHERE id = ? AND user_id = ?')
    .run(next.name, next.secret, next.recipients, next.active ? 1 : 0, id, userId)
  return presentChannel(getChannel(db, userId, id))
}
export function removeChannel(db: Db, userId: number, id: number): void {
  assertOwned(db, userId, 'notify_channels', id)
  if (db.prepare('SELECT 1 FROM notify_rule_channels WHERE channel_id = ?').get(id)) throw new AppError(409, 'Channel masih dipakai pengingat, jadi tidak bisa dihapus')
  removeOwned(db, userId, 'notify_channels', id)
}
export async function testChannel(db: Db, userId: number, id: number, post = fetch): Promise<{ recipient: string; error: string }[]> {
  const channel = getChannel(db, userId, id)
  const results = []
  for (const recipient of targets(channel)) {
    results.push({ recipient, error: await deliver(channel, recipient, `✅ Tes notifikasi Fins. Channel "${channel.name}" siap dipakai.`, post) })
  }
  return results
}

function saveRuleChannels(db: Db, userId: number, id: number, channelIds: number[]) {
  db.prepare('DELETE FROM notify_rule_channels WHERE rule_id = ?').run(id)
  const add = db.prepare('INSERT INTO notify_rule_channels (rule_id, channel_id) VALUES (?, ?)')
  for (const channelId of channelIds) {
    assertOwned(db, userId, 'notify_channels', channelId)
    add.run(id, channelId)
  }
}
export function createRule(db: Db, userId: number, input: NotifyRuleInput): NotifyRule {
  return db.transaction(() => {
    assertRoom(db, userId, 'notify_rules', MAX_RULES)
    const r = db.prepare('INSERT INTO notify_rules (user_id, kind, days, hour, template, active) VALUES (?, ?, ?, ?, ?, ?)')
      .run(userId, input.kind, input.days.join(), input.hour, input.template, input.active ? 1 : 0)
    const id = Number(r.lastInsertRowid)
    saveRuleChannels(db, userId, id, input.channelIds)
    return getRule(db, id)
  })()
}
export function updateRule(db: Db, userId: number, id: number, input: NotifyRuleInput): NotifyRule {
  return db.transaction(() => {
    assertOwned(db, userId, 'notify_rules', id)
    db.prepare('UPDATE notify_rules SET kind = ?, days = ?, hour = ?, template = ?, active = ? WHERE id = ? AND user_id = ?')
      .run(input.kind, input.days.join(), input.hour, input.template, input.active ? 1 : 0, id, userId)
    saveRuleChannels(db, userId, id, input.channelIds)
    return getRule(db, id)
  })()
}
export const removeRule = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'notify_rules', id)

interface Due { key: string; date: string; values: Record<string, string> }

function dueDebts(db: Db, userId: number, kind: 'debt' | 'receivable', date: string): Due[] {
  return listDebts(db, userId).filter((d) => d.kind === kind).flatMap((d) => d.installments
    .filter((i) => i.dueDate === date && i.paid < i.amount)
    .map((i) => ({
      key: String(d.id), date,
      values: {
        nama: d.person, jumlah: formatRupiah(i.amount - i.paid), sisa: formatRupiah(d.remaining), catatan: d.note,
        cicilan: d.tenor > 1 ? `tagihan ke-${i.number} dari ${d.tenor}` : 'dibayar sekali',
      },
    })))
}

type Schedule = { id: number; amount: number; note: string; dompet: string; kategori: string; frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'; anchorDay: number; nextDate: string; endDate: string | null }
function dueRecurring(db: Db, userId: number, type: 'expense' | 'income', date: string, today: string): Due[] {
  // Pada hari H jadwalnya sudah dicatat dan bergeser ke periode berikutnya, jadi yang dibaca transaksinya.
  const rows = (date === today
    ? db.prepare(`SELECT t.recurring_id AS id, t.amount, t.note, w.name AS dompet, c.name AS kategori FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id JOIN categories c ON c.id = t.category_id
        WHERE t.user_id = ? AND t.type = ? AND t.date = ? AND t.recurring_id IS NOT NULL ORDER BY t.id`).all(userId, type, date)
    : (db.prepare(`SELECT r.id, r.amount, r.note, w.name AS dompet, c.name AS kategori, r.frequency, r.anchor_day AS anchorDay, r.next_date AS nextDate, r.end_date AS endDate
        FROM recurring r JOIN wallets w ON w.id = r.wallet_id JOIN categories c ON c.id = r.category_id
        WHERE r.user_id = ? AND r.type = ? AND r.active = 1 AND r.next_date <= ? AND (r.end_date IS NULL OR r.end_date >= ?) ORDER BY r.id`)
        .all(userId, type, date, date) as Schedule[]).filter((r) => {
        let next = r.nextDate
        while (next < date) next = addPeriod(next, r.frequency, r.anchorDay)
        return next === date
      })) as Pick<Schedule, 'id' | 'amount' | 'note' | 'dompet' | 'kategori'>[]
  return rows.map((r) => ({
    key: String(r.id), date,
    values: { nama: r.note || r.kategori, jumlah: formatRupiah(r.amount), dompet: r.dompet, kategori: r.kategori, catatan: r.note },
  }))
}

/** Mengirim semua pengingat untuk hari ini yang belum terkirim. Aman dipanggil berulang kali. */
export async function runReminders(db: Db, now = new Date(), post = fetch): Promise<void> {
  const today = todayJakarta(now)
  db.prepare('DELETE FROM notify_log WHERE at < ?').run(now.getTime() - KEEP_LOG)
  // Dicatat gagal dulu, baru dikirim: bila aplikasi mati di tengah jalan, pengiriman itu dicoba lagi.
  const claim = db.prepare(`INSERT INTO notify_log (user_id, rule_id, channel_id, recipient, event, title, ok, error, attempts, at)
    VALUES (@userId, @ruleId, @channelId, @recipient, @event, @title, 0, 'Pengiriman terputus', 1, @now)
    ON CONFLICT (rule_id, channel_id, recipient, event) DO UPDATE SET attempts = attempts + 1, at = excluded.at
    WHERE ok = 0 AND attempts < ${MAX_ATTEMPTS} AND at <= excluded.at - ${RETRY_AFTER} RETURNING id`)
  const finish = db.prepare('UPDATE notify_log SET ok = ?, error = ? WHERE id = ?')

  const rules = db.prepare(`SELECT ${ruleColumns} FROM notify_rules WHERE active = 1 AND hour <= ? ORDER BY id`).all(hourJakarta(now)) as RuleRow[]
  for (const rule of rules) {
    const channels = db.prepare(`SELECT ${channelColumns} FROM notify_channels WHERE active = 1 AND id IN (SELECT channel_id FROM notify_rule_channels WHERE rule_id = ?) ORDER BY id`)
      .all(rule.id) as ChannelRow[]
    if (!channels.length) continue
    for (const days of rule.days.split(',').map(Number)) {
      const date = addDays(today, days)
      const due = rule.kind === 'debt' || rule.kind === 'receivable'
        ? dueDebts(db, rule.userId, rule.kind, date)
        : dueRecurring(db, rule.userId, rule.kind === 'bill' ? 'expense' : 'income', date, today)
      for (const item of due) {
        const text = renderTemplate(rule.template || defaultTemplates[rule.kind], { ...item.values, tanggal: formatDate(item.date), hari: daysLeft(days) })
          .replaceAll('\u00a0', ' ')
        for (const channel of channels) for (const recipient of targets(channel)) {
          let row: { id: number } | undefined
          try {
            row = claim.get({
              userId: rule.userId, ruleId: rule.id, channelId: channel.id, recipient, now: now.getTime(),
              event: `${rule.kind}:${item.key}:${item.date}:${days}`, title: `${item.values.nama}, ${daysLeft(days)}`,
            }) as { id: number } | undefined
          } catch {
            continue // Pengingat atau channel-nya dihapus saat pengiriman lain sedang berjalan.
          }
          if (!row) continue
          const error = await deliver(channel, recipient, text, post)
          finish.run(error ? 0 : 1, error, row.id)
        }
      }
    }
  }
}
