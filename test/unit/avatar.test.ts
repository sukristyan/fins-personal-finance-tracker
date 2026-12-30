import { beforeEach, expect, test } from 'vitest'
import { MAX_AVATAR_BYTES, cropSize, initials, pan, startCrop, zoomTo } from '../../shared/avatar'
import { createDb, type Db } from '../../server/db'
import { getSessionUser, login, register, updateProfile } from '../../server/services/auth'
import { getAvatar, removeAvatar, setAvatar } from '../../server/services/avatars'
import { expectStatus } from './helpers'

const jpeg = (...rest: number[]) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...rest])
const wide = { width: 4000, height: 3000 }

let db: Db
let a: number
let b: number
beforeEach(() => {
  db = createDb(':memory:')
  a = register(db, { name: 'A', email: 'a@x.id', password: 'rahasia123' }).id
  b = register(db, { name: 'B', email: 'b@x.id', password: 'rahasia123' }).id
})

test('an uploaded photo shows up on the session user and in later profile changes', () => {
  const { token } = login(db, { email: 'a@x.id', password: 'rahasia123' })
  expect(getSessionUser(db, token)?.avatar).toBeNull()
  const { avatar } = setAvatar(db, a, jpeg(1))
  expect(avatar).toMatch(/^\/api\/auth\/avatar\?v=\w+$/)
  expect(getSessionUser(db, token)?.avatar).toBe(avatar)
  expect(updateProfile(db, a, { name: 'Baru', email: 'a@x.id' }).avatar).toBe(avatar)
  expect(getAvatar(db, a)).toEqual(jpeg(1))
})
test('a new photo replaces the old one under a new address', () => {
  const first = setAvatar(db, a, jpeg(1)).avatar
  expect(setAvatar(db, a, jpeg(2)).avatar).not.toBe(first)
  expect(getAvatar(db, a)).toEqual(jpeg(2))
})
test('photos belong to one user and can be removed', () => {
  setAvatar(db, a, jpeg(1))
  expectStatus(404, () => getAvatar(db, b))
  removeAvatar(db, b)
  expect(getAvatar(db, a)).toEqual(jpeg(1))
  expect(removeAvatar(db, a).avatar).toBeNull()
  expectStatus(404, () => getAvatar(db, a))
})
test('only small JPEG files are accepted', () => {
  expectStatus(422, () => setAvatar(db, a, Buffer.from('<svg onload="alert(1)"/>')))
  expectStatus(422, () => setAvatar(db, a, Buffer.alloc(0)))
  expectStatus(413, () => setAvatar(db, a, Buffer.concat([jpeg(), Buffer.alloc(MAX_AVATAR_BYTES)])))
})

test('a new crop is the largest centred square', () => {
  const c = startCrop(wide)
  expect(c).toEqual({ x: 2000, y: 1500, zoom: 1 })
  expect(cropSize(wide, c)).toBe(3000)
})
test('dragging follows the finger and stops at the edge of the photo', () => {
  expect(pan(wide, startCrop(wide), 0.1, 0.1)).toEqual({ x: 1700, y: 1500, zoom: 1 })
  expect(pan(wide, startCrop(wide), 9, 0).x).toBe(1500)
  expect(pan(wide, startCrop(wide), -9, 0).x).toBe(2500)
})
test('zooming keeps the point under the finger in place', () => {
  const before = startCrop(wide)
  const after = zoomTo(wide, before, 2, 0.25, -0.25)
  const point = (c: typeof before) => [c.x + 0.25 * cropSize(wide, c), c.y - 0.25 * cropSize(wide, c)]
  expect(after.zoom).toBe(2)
  expect(point(after)).toEqual(point(before))
})
test('zoom stays within limits and zooming out never leaves an empty edge', () => {
  expect(zoomTo(wide, startCrop(wide), 0.2).zoom).toBe(1)
  expect(zoomTo(wide, startCrop(wide), 99).zoom).toBe(4)
  const corner = pan(wide, zoomTo(wide, startCrop(wide), 4), -9, -9)
  expect(zoomTo(wide, corner, 1)).toEqual({ x: 2500, y: 1500, zoom: 1 })
})

test.each([['Galih', 'G'], ['budi  santoso', 'BS'], ['Ani Dwi Putri', 'AP'], ['', '?']])('initials of "%s"', (name, expected) => {
  expect(initials(name)).toBe(expected)
})
