import { formatRupiah, MAX_AMOUNT, parseRupiah, toSen } from '#shared/money'
import { transactionSchema } from '#shared/schemas'
import type { FlowType, TxType } from '#shared/types'
import type { Db } from '../db'
import { AppError, validate } from '../utils/errors'
import { listCategories } from './categories'
import { pickByName } from './common'
import { getDashboard } from './reports'
import { createTransaction } from './transactions'
import { listWallets } from './wallets'

const types: Record<string, TxType> = { pengeluaran: 'expense', pemasukan: 'income', transfer: 'transfer' }
const fallback = { expense: 'Pengeluaran lain', income: 'Pemasukan lain' }
// Spasi biasa, supaya enak dibacakan Siri dan disalin.
const rupiah = (sen: number) => formatRupiah(sen).replaceAll('\u00a0', ' ')

/** Angka dari Pintasan bisa berupa angka, ketikan, atau nominal Apple Pay yang formatnya mengikuti bahasa HP. */
function readAmount(value: unknown): number {
  if (typeof value === 'number' && Number(value.toFixed(2)) === value && value > 0 && value * 100 <= MAX_AMOUNT) return toSen(value)
  if (typeof value === 'string') {
    const text = value.trim().replace(/^(?:rp|idr)\.?\s*/i, '')
    const sen = parseRupiah(/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(text) ? text.replaceAll(',', '') : text)
    if (sen) return sen
  }
  throw new AppError(422, 'Jumlah tidak terbaca. Isi "jumlah" dengan angka rupiah, misalnya 25000.')
}

const wallets = (db: Db, userId: number) => listWallets(db, userId).filter((w) => !w.archived)
const categories = (db: Db, userId: number, type: FlowType) => listCategories(db, userId).filter((c) => c.type === type)

/** Mencatat satu transaksi dari Pintasan iPhone dan mengembalikan kalimat untuk ditampilkan atau dibacakan. */
export function recordFromShortcut(db: Db, userId: number, body: unknown, today: string): string {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const text = (key: string) => (input[key] == null ? '' : String(input[key]).trim())
  const amount = readAmount(input.jumlah)
  const type = types[text('tipe').toLowerCase() || 'pengeluaran']
  if (!type) throw new AppError(422, `Tipe "${text('tipe')}" tidak dikenal. Pilihan: ${Object.keys(types).join(', ')}`)
  const own = wallets(db, userId)
  if (!own.length) throw new AppError(422, 'Belum ada dompet. Buat dulu di aplikasi.')
  const wallet = (name: string) => pickByName('Dompet', own, name).id
  const base = { type, amount, date: today, note: text('catatan'), walletId: text('dompet') ? wallet(text('dompet')) : own[0]!.id }

  let extra: object
  if (type === 'transfer') {
    if (!text('ke')) throw new AppError(422, 'Isi "ke" dengan nama dompet tujuan')
    extra = { toWalletId: wallet(text('ke')) }
  } else {
    const all = categories(db, userId, type)
    extra = { categoryId: text('kategori') || !all.length ? pickByName('Kategori', all, text('kategori')).id : (all.find((c) => c.name === fallback[type]) ?? all.at(-1)!).id }
  }
  const t = createTransaction(db, userId, validate(transactionSchema, { ...base, ...extra }))
  const what = [t.categoryName, t.note].filter(Boolean).join(', ')
  const left = listWallets(db, userId).filter((w) => w.id === t.walletId || w.id === t.toWalletId).sort((a) => (a.id === t.walletId ? -1 : 1))
  const label = Object.keys(types).find((k) => types[k] === type)
  return `Tercatat: ${label} ${rupiah(t.amount)}${what && `, ${what}`}. Saldo ${left.map((w) => `${w.name} ${rupiah(w.balance)}`).join(', ')}.`
}

export function readShortcut(db: Db, userId: number, what: unknown, today: string): string {
  const names = (items: { name: string }[]) => items.map((i) => i.name).join('\n')
  switch (what || 'saldo') {
    case 'saldo': {
      const { totalBalance, month } = getDashboard(db, userId, today)
      return `Total saldo ${rupiah(totalBalance)}. Bulan ini masuk ${rupiah(month.income)}, keluar ${rupiah(month.expense)}.`
    }
    case 'dompet': return names(wallets(db, userId))
    case 'kategori': return names(categories(db, userId, 'expense'))
    case 'kategori-pemasukan': return names(categories(db, userId, 'income'))
    default: throw new AppError(422, 'Pilihan "isi": saldo, dompet, kategori, atau kategori-pemasukan')
  }
}
