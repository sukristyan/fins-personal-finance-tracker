import type { CategoryInput, CategoryUpdate } from '#shared/schemas'
import type { Category } from '#shared/types'
import type { Db } from '../db'
import { assertOwned, onDuplicate, removeOwned } from './common'

const DUPLICATE = 'Nama kategori sudah dipakai'
const get = (db: Db, id: number) => db.prepare('SELECT id, name, type, color FROM categories WHERE id = ?').get(id) as Category

export const listCategories = (db: Db, userId: number) =>
  db.prepare('SELECT id, name, type, color FROM categories WHERE user_id = ? ORDER BY type, id').all(userId) as Category[]

export function createCategory(db: Db, userId: number, input: CategoryInput): Category {
  const r = onDuplicate(DUPLICATE, () =>
    db.prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)').run(userId, input.name, input.type, input.color))
  return get(db, Number(r.lastInsertRowid))
}
export function updateCategory(db: Db, userId: number, id: number, input: CategoryUpdate): Category {
  assertOwned(db, userId, 'categories', id)
  onDuplicate(DUPLICATE, () => db.prepare('UPDATE categories SET name = ?, color = ? WHERE id = ? AND user_id = ?').run(input.name, input.color, id, userId))
  return get(db, id)
}
export const removeCategory = (db: Db, userId: number, id: number) => removeOwned(db, userId, 'categories', id)
