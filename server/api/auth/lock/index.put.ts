import { enableLock } from '../../../services/lock'

export default userApi(async (event, db, user) => {
  setLockCookie(event, await enableLock(db, user, sessionToken(event), siteOrigin(event), await readBody(event)))
  return { ok: true }
})
