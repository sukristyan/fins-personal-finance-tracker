/** Menolak permintaan tulis yang berasal dari situs lain (CSRF). */
export default defineEventHandler((event) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return
  const origin = getHeader(event, 'origin')
  if (!origin) return
  const host = URL.canParse(origin) ? new URL(origin).host : null
  if (host !== getRequestHost(event, { xForwardedHost: true })) {
    throw createError({ statusCode: 403, message: 'Asal permintaan tidak diizinkan' })
  }
})
