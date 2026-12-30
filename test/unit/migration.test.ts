import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterAll, expect, test } from 'vitest'
import { createDb } from '../../server/db'
import { schema } from '../../server/db/schema.sql'

const dir = mkdtempSync(join(tmpdir(), 'fins-migrasi-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

test('amounts saved in whole rupiah become sen exactly once, with a backup of the original', () => {
  const path = join(dir, 'lama.db')
  const old = new Database(path)
  old.exec(schema)
  old.exec(`INSERT INTO users (id, name, email, password_hash) VALUES (1, 'A', 'a@x.id', 'x');
    INSERT INTO wallets (id, user_id, name, type, initial_balance) VALUES (1, 1, 'BCA', 'bank', -3951157);
    INSERT INTO categories (id, user_id, name, type, color) VALUES (1, 1, 'Makan', 'expense', '#000000');
    INSERT INTO recurring (user_id, type, amount, wallet_id, category_id, frequency, anchor_day, next_date) VALUES (1, 'expense', 1, 1, 1, 'daily', 1, '2030-01-01');
    INSERT INTO transactions (user_id, type, amount, date, wallet_id, category_id) VALUES (1, 'expense', 2, '2026-12-01', 1, 1);
    INSERT INTO budgets (user_id, category_id, month, amount) VALUES (1, 1, '2026-12', 3);
    INSERT INTO goals (id, user_id, name, target_amount) VALUES (1, 1, 'G', 4);
    INSERT INTO goal_entries (user_id, goal_id, amount, date) VALUES (1, 1, -5, '2026-12-01');
    INSERT INTO debts (id, user_id, kind, person, amount) VALUES (1, 1, 'debt', 'B', 6);
    INSERT INTO debt_payments (user_id, debt_id, amount, date) VALUES (1, 1, 7, '2026-12-01');`)
  old.close()

  const read = (db: Database.Database) => ['initial_balance FROM wallets', 'amount FROM recurring', 'amount FROM transactions', 'amount FROM budgets',
    'target_amount FROM goals', 'amount FROM goal_entries', 'amount FROM debts', 'amount FROM debt_payments'].map((q) => db.prepare(`SELECT ${q}`).pluck().get())
  createDb(path).close()
  const again = createDb(path)
  expect(read(again)).toEqual([-395_115_700, 100, 200, 300, 400, -500, 600, 700])
  again.close()
  const backup = new Database(`${path}.sebelum-sen`, { readonly: true })
  expect(read(backup)).toEqual([-3951157, 1, 2, 3, 4, -5, 6, 7])
  backup.close()
})

test('a new database needs no backup', () => {
  const path = join(dir, 'baru.db')
  createDb(path).close()
  expect(existsSync(`${path}.sebelum-sen`)).toBe(false)
})
