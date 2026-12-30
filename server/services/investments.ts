import type { InvestmentCreateInput, InvestmentEntryInput, InvestmentInput } from '#shared/schemas'
import type { Investment, InvestmentEntry } from '#shared/types'
import type { Db } from '../db'
import { AppError, notFound } from '../utils/errors'
import { assertOwned, removeOwned } from './common'

/** Setoran dan penarikan menggeser nilai; catatan nilai menggantikannya. Catatan diurutkan dari yang paling lama. */
function summarize(entries: InvestmentEntry[]) {
  let value = 0
  let deposited = 0
  let withdrawn = 0
  let valuedAt: string | null = null
  let valid = true
  for (const e of entries) {
    if (e.type === 'value') { value = e.amount; valuedAt = e.date }
    else if (e.type === 'deposit') { value += e.amount; deposited += e.amount }
    else { value -= e.amount; withdrawn += e.amount }
    if (value < 0) valid = false
  }
  const gain = value + withdrawn - deposited
  return { valid, value, deposited, withdrawn, gain, gainPercent: deposited ? Math.round((gain * 1000) / deposited) / 10 : 0, valuedAt }
}
type Row = InvestmentEntry & { investmentId: number }
const entriesOf = (db: Db, userId: number) => db.prepare(`
  SELECT id, investment_id AS investmentId, type, amount, date FROM investment_entries WHERE user_id = ? ORDER BY date, id`).all(userId) as Row[]

export function listInvestments(db: Db, userId: number): Investment[] {
  const rows = db.prepare('SELECT id, name, platform, kind, note FROM investments WHERE user_id = ? ORDER BY platform COLLATE NOCASE, id')
    .all(userId) as Pick<Investment, 'id' | 'name' | 'platform' | 'kind' | 'note'>[]
  const entries = Map.groupBy(entriesOf(db, userId), (e) => e.investmentId)
  return rows.map((r) => {
    const { valid: _, ...totals } = summarize(entries.get(r.id) ?? [])
    return { ...r, ...totals }
  })
}
const get = (db: Db, userId: number, id: number) => listInvestments(db, userId).find((i) => i.id === id)!

/** Menjalankan perubahan riwayat, lalu membatalkannya bila nilai investasi pernah menjadi minus. */
function changeEntries(db: Db, userId: number, id: number, message: string, change: () => void): Investment {
  return db.transaction(() => {
    change()
    if (!summarize(entriesOf(db, userId).filter((e) => e.investmentId === id)).valid) throw new AppError(422, message)
    return get(db, userId, id)
  })()
}
const insertEntry = (db: Db, userId: number, id: number, e: InvestmentEntryInput) =>
  db.prepare('INSERT INTO investment_entries (user_id, investment_id, type, amount, date) VALUES (?, ?, ?, ?, ?)').run(userId, id, e.type, e.amount, e.date)

export function createInvestment(db: Db, userId: number, input: InvestmentCreateInput, today: string): Investment {
  return db.transaction(() => {
    const r = db.prepare('INSERT INTO investments (user_id, name, platform, kind, note) VALUES (?, ?, ?, ?, ?)')
      .run(userId, input.name, input.platform, input.kind, input.note)
    const id = Number(r.lastInsertRowid)
    // Tanpa modal, nilai sekarang dianggap modalnya supaya tidak terhitung sebagai untung.
    const capital = input.capital ?? input.value
    if (capital) insertEntry(db, userId, id, { type: 'deposit', amount: capital, date: today })
    if (input.value != null && input.value !== capital) insertEntry(db, userId, id, { type: 'value', amount: input.value, date: today })
    return get(db, userId, id)
  })()
}
export function updateInvestment(db: Db, userId: number, id: number, input: InvestmentInput): Investment {
  assertOwned(db, userId, 'investments', id)
  db.prepare('UPDATE investments SET name = ?, platform = ?, kind = ?, note = ? WHERE id = ? AND user_id = ?')
    .run(input.name, input.platform, input.kind, input.note, id, userId)
  return get(db, userId, id)
}
export const removeInvestment = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'investments', id)

export function listInvestmentEntries(db: Db, userId: number, id: number): InvestmentEntry[] {
  assertOwned(db, userId, 'investments', id)
  return db.prepare('SELECT id, type, amount, date FROM investment_entries WHERE investment_id = ? ORDER BY date DESC, id DESC').all(id) as InvestmentEntry[]
}
export function addInvestmentEntry(db: Db, userId: number, id: number, input: InvestmentEntryInput): Investment {
  assertOwned(db, userId, 'investments', id)
  return changeEntries(db, userId, id, 'Penarikan melebihi nilai pada tanggal itu', () => insertEntry(db, userId, id, input))
}
export function removeInvestmentEntry(db: Db, userId: number, id: number, entryId: number): void {
  if (!listInvestmentEntries(db, userId, id).some((e) => e.id === entryId)) throw notFound('Catatan')
  changeEntries(db, userId, id, 'Tidak bisa dihapus karena sebagian nilainya sudah ditarik', () =>
    db.prepare('DELETE FROM investment_entries WHERE id = ? AND user_id = ?').run(entryId, userId))
}
