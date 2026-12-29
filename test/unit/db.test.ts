import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { createDb } from '../../server/db'

test('reopening an existing database keeps its data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fins-'))
  try {
    const path = join(dir, 'nested', 'fins.db')
    const a = createDb(path)
    a.prepare("INSERT INTO users (name, email, password_hash) VALUES ('A', 'a@x.id', 'h')").run()
    a.close()
    const b = createDb(path)
    expect(b.prepare('SELECT count(*) AS n FROM users').get()).toEqual({ n: 1 })
    b.close()
  } finally {
    rmSync(dir, { recursive: true })
  }
})
test('enforces foreign keys', () => {
  const db = createDb(':memory:')
  expect(() => db.prepare("INSERT INTO wallets (user_id, name, type) VALUES (9, 'X', 'cash')").run()).toThrow(/FOREIGN KEY/)
})
