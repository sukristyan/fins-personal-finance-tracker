import { createHash } from 'node:crypto'
import { MAX_AVATAR_BYTES } from '#shared/avatar'
import type { User } from '#shared/types'
import type { Db } from '../db'
import { AppError, notFound } from '../utils/errors'
import { findUser } from './auth'

export const avatarTooBig = () => new AppError(413, 'Ukuran foto terlalu besar')

export function setAvatar(db: Db, userId: number, image: Buffer): User {
  if (image.length > MAX_AVATAR_BYTES) throw avatarTooBig()
  if (image.length < 4 || image.readUIntBE(0, 3) !== 0xffd8ff) throw new AppError(422, 'Foto harus berformat JPEG')
  const version = createHash('sha256').update(image).digest('hex').slice(0, 16)
  db.prepare('INSERT OR REPLACE INTO avatars (user_id, image, version) VALUES (?, ?, ?)').run(userId, image, version)
  return findUser(db, userId)
}

export function getAvatar(db: Db, userId: number): Buffer {
  const row = db.prepare('SELECT image FROM avatars WHERE user_id = ?').get(userId) as { image: Buffer } | undefined
  if (!row) throw notFound('Foto profil')
  return row.image
}

export function removeAvatar(db: Db, userId: number): User {
  db.prepare('DELETE FROM avatars WHERE user_id = ?').run(userId)
  return findUser(db, userId)
}
