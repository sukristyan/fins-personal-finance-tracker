import type { H3Event } from 'h3'
import type { z } from 'zod'
import type { User } from '#shared/types'
import { useDb, type Db } from '../db'
import { getSessionUser, SESSION_DAYS } from '../services/auth'
import { lockState } from '../services/lock'
import { getTokenUser } from '../services/tokens'
import { AppError, validate } from './errors'

const COOKIE = 'fins_session'
export const sessionToken = (event: H3Event) => getCookie(event, COOKIE) ?? ''

// Hanya percaya X-Real-IP bila memang ada proxy yang mengisinya; tanpa proxy, header itu bisa dipalsukan pengunjung.
export const clientIp = (event: H3Event) =>
  (process.env.FINS_TRUST_PROXY === '1' && getHeader(event, 'x-real-ip')) || getRequestIP(event) || ''

// Secure mengikuti protokol permintaan: tetap aman di HTTPS, dan login tetap jalan lewat HTTP di jaringan lokal.
const cookieOptions = (event: H3Event) =>
  ({ httpOnly: true, sameSite: 'lax', path: '/', secure: getRequestProtocol(event) === 'https' }) as const
export const startSession = (event: H3Event, token: string) =>
  setCookie(event, COOKIE, token, { ...cookieOptions(event), maxAge: SESSION_DAYS * 86_400 })
export const endSession = (event: H3Event) => deleteCookie(event, COOKIE, cookieOptions(event))

export const readValid = async <S extends z.ZodType>(event: H3Event, schema: S) =>
  validate(schema, await readBody(event).catch(() => undefined))
export const queryValid = <S extends z.ZodType>(event: H3Event, schema: S) =>
  validate(schema, Object.fromEntries(Object.entries(getQuery(event)).filter(([, v]) => v !== '')))

export function routeId(event: H3Event, name = 'id'): number {
  const id = Number(getRouterParam(event, name))
  if (!Number.isSafeInteger(id) || id < 1) throw new AppError(404, 'Data tidak ditemukan')
  return id
}

export const publicApi = <T>(fn: (event: H3Event, db: Db) => T | Promise<T>) =>
  defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'no-store')
    try {
      return await fn(event, useDb())
    } catch (e) {
      if (e instanceof AppError) throw createError({ statusCode: e.status, message: e.message })
      throw e
    }
  })

export const userApi = <T>(fn: (event: H3Event, db: Db, user: User) => T | Promise<T>, { whileLocked = false } = {}) =>
  publicApi((event, db) => {
    const user = getSessionUser(db, sessionToken(event))
    if (!user) throw new AppError(401, 'Silakan masuk terlebih dahulu')
    if (!whileLocked && lockState(db, sessionToken(event)) === 'locked') throw new AppError(423, 'Fins terkunci. Buka dengan Face ID.')
    return fn(event, db, user)
  })

/** Untuk agen dan Pintasan, yang membawa token Bearer dan bukan cookie sesi. */
export function tokenAccess(event: H3Event, db: Db) {
  const token = /^Bearer (\S+)$/i.exec(getHeader(event, 'authorization') ?? '')?.[1]
  const access = token ? getTokenUser(db, token) : null
  if (access) return access
  setHeader(event, 'WWW-Authenticate', 'Bearer')
  throw new AppError(401, 'Token tidak valid atau sudah dicabut')
}

// HP yang pernah memasang kunci dikenali lagi setelah keluar, supaya kuncinya tidak perlu dipasang ulang.
const LOCK_COOKIE = 'fins_lock'
export const lockCookie = (event: H3Event) => getCookie(event, LOCK_COOKIE)
export const setLockCookie = (event: H3Event, id: string) => setCookie(event, LOCK_COOKIE, id, { ...cookieOptions(event), maxAge: 400 * 86_400 })
export const clearLockCookie = (event: H3Event) => deleteCookie(event, LOCK_COOKIE, cookieOptions(event))
/** Alamat situs seperti yang dilihat browser. Header Origin sudah dicocokkan dengan host di middleware origin. */
export const siteOrigin = (event: H3Event) =>
  getHeader(event, 'origin') ?? getRequestURL(event, { xForwardedHost: true, xForwardedProto: true }).origin
