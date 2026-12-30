import { parseRupiah, toRupiah } from '#shared/money'
import { transactionSchema, type TransactionFilter } from '#shared/schemas'
import type { TxType } from '#shared/types'
import type { Db } from '../db'
import { AppError } from '../utils/errors'
import { listCategories } from './categories'
import { createTransaction, listAllTransactions } from './transactions'
import { listWallets } from './wallets'

const COLUMNS = ['tanggal', 'tipe', 'jumlah', 'dompet', 'dompet_tujuan', 'kategori', 'catatan']
const MAX_ROWS = 5000
const typeLabel: Record<TxType, string> = { income: 'pemasukan', expense: 'pengeluaran', transfer: 'transfer' }
const typeByLabel = new Map(Object.entries(typeLabel).map(([k, v]) => [v, k as TxType]))

// Awalan ' mencegah spreadsheet menjalankan isi sel sebagai rumus; dilepas lagi saat impor.
const escapeText = (s: string) => (/^[=+\-@\t\r']/.test(s) ? `'${s}` : s)
const unescapeText = (s: string) => (/^'[=+\-@\t\r']/.test(s) ? s.slice(1) : s)
const quote = (s: string) => (/[",;\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s)

export function exportCsv(db: Db, userId: number, filter: TransactionFilter): string {
  const rows = listAllTransactions(db, userId, filter).reverse().map((t) => [
    t.date, typeLabel[t.type], String(toRupiah(t.amount)),
    ...[t.walletName, t.toWalletName ?? '', t.categoryName ?? '', t.note].map(escapeText),
  ])
  return [COLUMNS, ...rows].map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n'
}

function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const header = src.split(/\r?\n/, 1)[0]!
  const sep = header.includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const endRow = () => { row.push(cell); rows.push(row); row = []; cell = '' }
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (quoted) {
      if (ch !== '"') cell += ch
      else if (src[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === sep) { row.push(cell); cell = '' }
    else if (ch === '\n') endRow()
    else if (ch !== '\r') cell += ch
  }
  if (quoted) throw new AppError(422, 'File CSV rusak: ada tanda kutip yang tidak ditutup')
  if (cell || row.length) endRow()
  return rows
}

function nameIndex(items: { id: number; name: string }[]) {
  const exact = new Map(items.map((i) => [i.name, i.id]))
  const loose = new Map(items.map((i) => [i.name.toLowerCase(), i.id]))
  return (name: string) => exact.get(name) ?? loose.get(name.toLowerCase())
}

export function importCsv(db: Db, userId: number, text: string): { imported: number } {
  const [header, ...rows] = parseCsv(text)
  if (header?.map((h) => h.trim().toLowerCase()).join() !== COLUMNS.join()) {
    throw new AppError(422, `Kolom CSV harus: ${COLUMNS.join(', ')}`)
  }
  const filled = rows.map((cells, i) => ({ cells, line: i + 2 })).filter((r) => r.cells.some((c) => c.trim()))
  if (!filled.length) throw new AppError(422, 'File CSV tidak berisi transaksi')
  if (filled.length > MAX_ROWS) throw new AppError(422, 'Maksimal 5.000 transaksi per impor')

  const wallet = nameIndex(listWallets(db, userId))
  const categories = listCategories(db, userId)
  const category = { income: nameIndex(categories.filter((c) => c.type === 'income')), expense: nameIndex(categories.filter((c) => c.type === 'expense')) }

  db.transaction(() => {
    for (const { cells, line } of filled) {
      const fail = (message: string): never => { throw new AppError(422, `Baris ${line}: ${message}`) }
      if (cells.slice(COLUMNS.length).some((c) => c.trim())) fail('kolom berlebih. Beri tanda kutip pada teks yang berisi pemisah')
      const [date = '', label = '', amountText = '', from = '', to = '', cat = '', note = ''] = cells.map((c) => unescapeText(c.trim()))
      const type = typeByLabel.get(label.toLowerCase()) ?? fail('tipe harus pemasukan, pengeluaran, atau transfer')
      const amount = parseRupiah(amountText) ?? fail(`jumlah "${amountText}" tidak valid`)
      const findWallet = (name: string) => wallet(name) ?? fail(`dompet "${name}" tidak ditemukan`)
      const base = { type, amount, date, note, walletId: findWallet(from) }
      const parsed = transactionSchema.safeParse(type === 'transfer'
        ? { ...base, toWalletId: findWallet(to) }
        : { ...base, categoryId: category[type](cat) ?? fail(`kategori ${label.toLowerCase()} "${cat}" tidak ditemukan`) })
      if (!parsed.success) {
        const issue = parsed.error.issues[0]!
        return fail(issue.path[0] === 'date' ? `tanggal "${date}" tidak valid, gunakan format 2027-01-31` : issue.message)
      }
      try {
        createTransaction(db, userId, parsed.data)
      } catch (e) {
        if (e instanceof AppError) fail(e.message)
        throw e
      }
    }
  })()
  return { imported: filled.length }
}
