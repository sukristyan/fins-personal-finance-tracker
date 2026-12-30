import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { LoginInput, PasswordInput, ProfileInput, RegisterInput } from '#shared/schemas'
import type { User } from '#shared/types'
import type { Db } from '../db'
import { AppError } from '../utils/errors'
import { onDuplicate } from './common'

export const SESSION_DAYS = 30
const EMAIL_TAKEN = 'Email sudah terdaftar'

const defaultCategories: [string, 'income' | 'expense', string][] = [
  ['Gaji', 'income', '#1baf7a'],
  ['Bonus', 'income', '#2a78d6'],
  ['Pemasukan lain', 'income', '#4a3aa7'],
  ['Makan & minum', 'expense', '#eb6834'],
  ['Transportasi', 'expense', '#2a78d6'],
  ['Belanja', 'expense', '#e87ba4'],
  ['Tagihan', 'expense', '#eda100'],
  ['Kesehatan', 'expense', '#e34948'],
  ['Hiburan', 'expense', '#4a3aa7'],
  ['Pendidikan', 'expense', '#1baf7a'],
  ['Pengeluaran lain', 'expense', '#008300'],
]

export const digest = (token: string) => createHash('sha256').update(token).digest('hex')

function hashPassword(password: string, salt = randomBytes(16).toString('hex')): string {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}
function verifyPassword(password: string, stored: string): boolean {
  const actual = Buffer.from(hashPassword(password, stored.split(':')[0]))
  const expected = Buffer.from(stored)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
// Dipakai saat email tidak dikenal, agar waktu respons tidak membocorkan email mana yang terdaftar.
const dummyHash = hashPassword(randomBytes(16).toString('hex'))

const userColumns = "u.id, u.name, u.email, '/api/auth/avatar?v=' || a.version AS avatar"
export const findUser = (db: Db, id: number) =>
  db.prepare(`SELECT ${userColumns} FROM users u LEFT JOIN avatars a ON a.user_id = u.id WHERE u.id = ?`).get(id) as User

export function register(db: Db, input: RegisterInput): User {
  const passwordHash = hashPassword(input.password)
  return db.transaction(() => {
    const { lastInsertRowid } = onDuplicate(EMAIL_TAKEN, () =>
      db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(input.name, input.email.toLowerCase(), passwordHash))
    const id = Number(lastInsertRowid)
    const addCategory = db.prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)')
    for (const c of defaultCategories) addCategory.run(id, ...c)
    db.prepare("INSERT INTO wallets (user_id, name, type) VALUES (?, 'Tunai', 'cash')").run(id)
    return findUser(db, id)
  })()
}

export function login(db: Db, input: LoginInput): { user: User; token: string } {
  const row = db.prepare('SELECT id, password_hash AS hash FROM users WHERE email = ?').get(input.email) as { id: number; hash: string } | undefined
  if (!verifyPassword(input.password, row?.hash ?? dummyHash) || !row) throw new AppError(401, 'Email atau password salah')
  const token = randomBytes(32).toString('hex')
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(digest(token), row.id, Date.now() + SESSION_DAYS * 86_400_000)
  return { user: findUser(db, row.id), token }
}

export function getSessionUser(db: Db, token: string): User | null {
  return (db.prepare(`SELECT ${userColumns} FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN avatars a ON a.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(digest(token), Date.now()) as User | undefined) ?? null
}

export function logout(db: Db, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token))
}

export function updateProfile(db: Db, userId: number, input: ProfileInput): User {
  onDuplicate(EMAIL_TAKEN, () => db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(input.name, input.email, userId))
  return findUser(db, userId)
}

export function changePassword(db: Db, userId: number, input: PasswordInput, keepToken: string): void {
  const { hash } = db.prepare('SELECT password_hash AS hash FROM users WHERE id = ?').get(userId) as { hash: string }
  if (!verifyPassword(input.current, hash)) throw new AppError(422, 'Password saat ini salah')
  const next = hashPassword(input.next)
  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(next, userId)
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(userId, digest(keepToken))
  })()
}
