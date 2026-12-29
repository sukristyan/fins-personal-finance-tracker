import { logout } from '../../services/auth'

export default publicApi((event, db) => {
  logout(db, sessionToken(event))
  endSession(event)
  return { ok: true }
})
