import { unlock } from '../../../services/lock'

export default userApi(async (event, db) => {
  await unlock(db, sessionToken(event), siteOrigin(event), await readBody(event))
  return { ok: true }
}, { whileLocked: true })
