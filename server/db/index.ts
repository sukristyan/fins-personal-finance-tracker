import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import Database from 'better-sqlite3'
import { schema } from './schema.sql'

export type Db = Database.Database

export function createDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true })
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(schema)
  return db
}

let instance: Db | undefined
export const useDb = (): Db => (instance ??= createDb(process.env.FINS_DB_PATH || 'data/fins.db'))
