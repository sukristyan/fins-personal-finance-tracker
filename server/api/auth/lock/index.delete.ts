import { disableLock } from '../../../services/lock'

export default userApi((event, db) => {
  disableLock(db, sessionToken(event))
  clearLockCookie(event)
  return { ok: true }
})
