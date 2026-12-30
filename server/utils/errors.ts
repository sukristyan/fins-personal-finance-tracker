import type { z } from 'zod'

export class AppError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}
export const notFound = (what = 'Data') => new AppError(404, `${what} tidak ditemukan`)

export function validate<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const r = schema.safeParse(value)
  if (!r.success) throw new AppError(422, r.error.issues[0]?.message ?? 'Data tidak valid')
  return r.data
}
