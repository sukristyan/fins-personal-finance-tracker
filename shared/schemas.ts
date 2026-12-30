import { z } from 'zod'
import { addPeriod, isValidDate, todayJakarta } from './dates'
import { MAX_TENOR } from './installments'
import { MAX_AMOUNT } from './money'
import { channelSpecs, MAX_RECIPIENTS, MAX_REMINDER_DAYS, parseRecipients, reminderKinds, unknownVariables, type ChannelType, type ReminderKind } from './notifications'

const id = (label: string) => z.number({ error: `${label} wajib dipilih` }).int().positive(`${label} wajib dipilih`)
const text = (label: string, max: number) =>
  z.string({ error: `${label} wajib diisi` }).trim().min(1, `${label} wajib diisi`).max(max, `${label} maksimal ${max} karakter`)
const note = z.string().trim().max(500, 'Catatan maksimal 500 karakter').default('')

export const amount = z
  .number({ error: 'Jumlah wajib diisi' })
  .int('Jumlah maksimal 2 angka di belakang koma')
  .positive('Jumlah harus lebih dari 0')
  .max(MAX_AMOUNT, 'Jumlah terlalu besar')
export const date = z.string({ error: 'Tanggal wajib diisi' }).refine(isValidDate, 'Tanggal tidak valid')
export const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Bulan tidak valid')
const optionalDate = date.nullish().transform((v) => v ?? null)
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Warna tidak valid')
const flow = z.enum(['income', 'expense'], { error: 'Tipe tidak valid' })

const email = z.string({ error: 'Email wajib diisi' }).trim().toLowerCase().max(254).pipe(z.email('Email tidak valid'))
const newPassword = z.string({ error: 'Password wajib diisi' }).min(8, 'Password minimal 8 karakter').max(200, 'Password terlalu panjang')
const anyPassword = z.string({ error: 'Password wajib diisi' }).min(1, 'Password wajib diisi').max(200, 'Password terlalu panjang')

export const registerSchema = z.object({ name: text('Nama', 80), email, password: newPassword })
export const loginSchema = z.object({ email, password: anyPassword })
export const profileSchema = z.object({ name: text('Nama', 80), email })
export const passwordSchema = z.object({ current: anyPassword, next: newPassword })

export const walletSchema = z.object({
  name: text('Nama dompet', 60),
  type: z.enum(['cash', 'bank', 'ewallet'], { error: 'Jenis dompet tidak valid' }),
  initialBalance: z.number({ error: 'Saldo awal wajib diisi' }).int().min(-MAX_AMOUNT).max(MAX_AMOUNT, 'Saldo awal terlalu besar'),
  archived: z.boolean().default(false),
})
export const categorySchema = z.object({ name: text('Nama kategori', 60), type: flow, color })
export const categoryUpdateSchema = categorySchema.omit({ type: true })

const entry = { amount, date, note, walletId: id('Dompet') }
export const transactionSchema = z.discriminatedUnion('type', [
  z.object({ ...entry, type: z.literal('income'), categoryId: id('Kategori') }),
  z.object({ ...entry, type: z.literal('expense'), categoryId: id('Kategori') }),
  z.object({ ...entry, type: z.literal('transfer'), toWalletId: id('Dompet tujuan') }),
], { error: 'Tipe transaksi tidak valid' })

const queryId = z.coerce.number().int().positive().optional()
export const transactionFilterSchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(['income', 'expense', 'transfer']).optional(),
  walletId: queryId,
  categoryId: queryId,
  from: date.optional(),
  to: date.optional(),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
})
export const rangeSchema = z
  .object({ from: date, to: date })
  .refine((r) => r.from <= r.to, 'Tanggal awal harus sebelum tanggal akhir')
  .refine((r) => Number(r.to.slice(0, 4)) - Number(r.from.slice(0, 4)) <= 10, 'Rentang maksimal 10 tahun')
export const monthQuerySchema = z.object({ month })

export const budgetSchema = z.object({ categoryId: id('Kategori'), month, amount })
export const goalSchema = z.object({ name: text('Nama target', 80), targetAmount: amount, deadline: optionalDate })
export const goalEntrySchema = z.object({
  amount: z.number({ error: 'Jumlah wajib diisi' }).int().min(-MAX_AMOUNT).max(MAX_AMOUNT, 'Jumlah terlalu besar').refine((n) => n !== 0, 'Jumlah tidak boleh 0'),
  date,
})
export const debtSchema = z.object({
  kind: z.enum(['debt', 'receivable'], { error: 'Jenis tidak valid' }),
  person: text('Nama orang', 80),
  amount,
  dueDate: optionalDate,
  tenor: z.number({ error: 'Tenor tidak valid' }).int('Tenor tidak valid').min(1, 'Tenor minimal 1 bulan').max(MAX_TENOR, `Tenor maksimal ${MAX_TENOR} bulan`).default(1),
  note,
}).refine((d) => d.tenor === 1 || d.dueDate, 'Tanggal tagihan pertama wajib diisi untuk tenor lebih dari 1 bulan')
export const debtPaymentSchema = z.object({ amount, date })
export const investmentSchema = z.object({
  name: text('Nama', 80),
  platform: text('Aplikasi atau tempat', 60),
  kind: z.enum(['savings', 'deposit', 'mutual_fund', 'stock', 'bond', 'gold', 'crypto', 'other'], { error: 'Jenis tidak valid' }),
  note,
})
const amountOrZero = z.number({ error: 'Jumlah wajib diisi' }).int('Jumlah maksimal 2 angka di belakang koma').min(0, 'Jumlah tidak boleh minus').max(MAX_AMOUNT, 'Jumlah terlalu besar')
export const investmentCreateSchema = investmentSchema.extend({ capital: amountOrZero.nullish(), value: amountOrZero.nullish() })
export const investmentEntrySchema = z.object({
  type: z.enum(['deposit', 'withdraw', 'value'], { error: 'Jenis catatan tidak valid' }),
  amount: amountOrZero,
  date: date.refine((d) => d <= todayJakarta(), 'Tanggal tidak boleh setelah hari ini'),
}).refine((e) => e.type === 'value' || e.amount > 0, 'Jumlah harus lebih dari 0')
export const recurringSchema = z.object({
  type: flow,
  amount,
  walletId: id('Dompet'),
  categoryId: id('Kategori'),
  note,
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly'], { error: 'Frekuensi tidak valid' }),
  nextDate: date.refine((d) => addPeriod(d, 'yearly', Number(d.slice(8))) >= todayJakarta(), 'Tanggal berikutnya paling lama 1 tahun yang lalu'),
  endDate: optionalDate,
  active: z.boolean().default(true),
})
export const importSchema = z.object({ csv: z.string({ error: 'File CSV wajib dipilih' }).min(1, 'File CSV kosong').max(2_000_000, 'File maksimal 2 MB') })

export const tokenSchema = z.object({ name: text('Nama token', 60), canWrite: z.boolean({ error: 'Hak akses wajib dipilih' }) })

const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as [K, ...K[]]
const channelFields = { name: text('Nama channel', 60), secret: z.string().trim().max(500).default(''), recipients: z.string().max(4000).default(''), active: z.boolean().default(true) }
export const notifyChannelUpdateSchema = z.object(channelFields)
export const notifyChannelSchema = z.object({ ...channelFields, type: z.enum(keys<ChannelType>(channelSpecs), { error: 'Jenis channel tidak valid' }) })
  .transform((c, ctx) => {
    const spec = channelSpecs[c.type]
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (spec.secret && !spec.secret.pattern.test(c.secret)) fail(c.secret ? `${spec.secret.label} tidak valid` : `${spec.secret.label} wajib diisi`)
    const { list, invalid } = parseRecipients(c.type, c.recipients)
    if (invalid.length) fail(`${spec.recipient!.label} tidak valid: ${invalid[0]!.slice(0, 40)}`)
    else if (spec.recipient && !list.length) fail(`${spec.recipient.label} wajib diisi`)
    else if (list.length > MAX_RECIPIENTS) fail(`Maksimal ${MAX_RECIPIENTS} penerima`)
    return { ...c, secret: spec.secret ? c.secret : '', recipients: list.join('\n') }
  })
export const notifyRuleSchema = z.object({
  kind: z.enum(keys<ReminderKind>(reminderKinds), { error: 'Jenis pengingat tidak valid' }),
  days: z.array(z.number().int().min(0, 'Hari tidak valid').max(MAX_REMINDER_DAYS, `Maksimal ${MAX_REMINDER_DAYS} hari sebelumnya`), { error: 'Pilih minimal satu hari' })
    .min(1, 'Pilih minimal satu hari').max(10, 'Maksimal 10 pilihan hari').transform((d) => [...new Set(d)].sort((a, b) => b - a)),
  hour: z.number({ error: 'Jam wajib dipilih' }).int().min(0).max(23),
  channelIds: z.array(id('Channel'), { error: 'Pilih minimal satu channel' }).min(1, 'Pilih minimal satu channel').max(20).transform((c) => [...new Set(c)]),
  template: z.string().trim().max(1000, 'Teks maksimal 1.000 karakter').refine((t) => !t || t.length >= 3, 'Teks minimal 3 karakter').default(''),
  active: z.boolean().default(true),
}).superRefine((r, ctx) => {
  const [unknown] = unknownVariables(r.kind, r.template)
  if (unknown) ctx.addIssue({ code: 'custom', message: `${unknown} tidak bisa dipakai untuk ${reminderKinds[r.kind]}` })
})

export type NotifyChannelInput = z.output<typeof notifyChannelSchema>
export type NotifyChannelUpdate = z.output<typeof notifyChannelUpdateSchema>
export type NotifyRuleInput = z.output<typeof notifyRuleSchema>
export type RegisterInput = z.output<typeof registerSchema>
export type LoginInput = z.output<typeof loginSchema>
export type ProfileInput = z.output<typeof profileSchema>
export type PasswordInput = z.output<typeof passwordSchema>
export type TokenInput = z.output<typeof tokenSchema>
export type WalletInput = z.output<typeof walletSchema>
export type CategoryInput = z.output<typeof categorySchema>
export type CategoryUpdate = z.output<typeof categoryUpdateSchema>
export type TransactionInput = z.output<typeof transactionSchema>
export type TransactionFilter = Partial<z.output<typeof transactionFilterSchema>>
export type BudgetInput = z.output<typeof budgetSchema>
export type GoalInput = z.output<typeof goalSchema>
export type GoalEntryInput = z.output<typeof goalEntrySchema>
export type DebtInput = z.output<typeof debtSchema>
export type DebtPaymentInput = z.output<typeof debtPaymentSchema>
export type InvestmentInput = z.output<typeof investmentSchema>
export type InvestmentCreateInput = z.output<typeof investmentCreateSchema>
export type InvestmentEntryInput = z.output<typeof investmentEntrySchema>
export type RecurringInput = z.output<typeof recurringSchema>
