import type { H3Event } from 'h3'
import type { z } from 'zod'
import type { User } from '#shared/types'
import { useDb, type Db } from '../db'
import { getSessionUser, SESSION_DAYS } from '../services/auth'
import { AppError } from './errors'

const COOKIE = 'fins_session'
export const sessionToken = (event: H3Event) => getCookie(event, COOKIE) ?? ''

// Secure mengikuti protokol permintaan: tetap aman di HTTPS, dan login tetap jalan lewat HTTP di jaringan lokal.
const cookieOptions = (event: H3Event) =>
  ({ httpOnly: true, sameSite: 'lax', path: '/', secure: getRequestProtocol(event) === 'https' }) as const
export const startSession = (event: H3Event, token: string) =>
  setCookie(event, COOKIE, token, { ...cookieOptions(event), maxAge: SESSION_DAYS * 86_400 })
export const endSession = (event: H3Event) => deleteCookie(event, COOKIE, cookieOptions(event))

function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const r = schema.safeParse(value)
  if (!r.success) throw new AppError(422, r.error.issues[0]?.message ?? 'Data tidak valid')
  return r.data
}
export const readValid = async <S extends z.ZodType>(event: H3Event, schema: S) =>
  parse(schema, await readBody(event).catch(() => undefined))
export const queryValid = <S extends z.ZodType>(event: H3Event, schema: S) =>
  parse(schema, Object.fromEntries(Object.entries(getQuery(event)).filter(([, v]) => v !== '')))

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

export const userApi = <T>(fn: (event: H3Event, db: Db, user: User) => T | Promise<T>) =>
  publicApi((event, db) => {
    const user = getSessionUser(db, sessionToken(event))
    if (!user) throw new AppError(401, 'Silakan masuk terlebih dahulu')
    return fn(event, db, user)
  })
