import { AppError } from './errors'

export function createLoginLimiter({ max = 10, windowMs = 15 * 60_000, now = Date.now } = {}) {
  const failures = new Map<string, { count: number; resetAt: number }>()
  return {
    check(key: string) {
      const f = failures.get(key)
      if (f && f.resetAt > now() && f.count >= max) {
        throw new AppError(429, 'Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.')
      }
    },
    fail(key: string) {
      for (const [k, f] of failures) if (f.resetAt <= now()) failures.delete(k)
      const f = failures.get(key) ?? { count: 0, resetAt: now() + windowMs }
      f.count++
      failures.set(key, f)
    },
    clear: (key: string) => void failures.delete(key),
  }
}
export const loginLimiter = createLoginLimiter()
