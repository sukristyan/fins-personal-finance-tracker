import { todayJakarta } from '#shared/dates'
import { readShortcut, recordFromShortcut } from '../services/shortcuts'

/** Untuk Pintasan iPhone. Jawabannya selalu teks biasa, termasuk saat gagal, supaya langsung bisa ditampilkan atau dibacakan. */
export default publicApi(async (event, db) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  try {
    const { user, canWrite } = tokenAccess(event, db)
    if (event.method === 'GET') return readShortcut(db, user.id, getQuery(event).isi, todayJakarta())
    if (event.method !== 'POST') throw new AppError(405, 'Gunakan GET atau POST')
    if (!canWrite) throw new AppError(403, 'Token ini hanya bisa membaca')
    return recordFromShortcut(db, user.id, await readBody(event).catch(() => undefined), todayJakarta())
  } catch (e) {
    if (!(e instanceof AppError)) throw e
    setResponseStatus(event, e.status)
    return e.message
  }
})
