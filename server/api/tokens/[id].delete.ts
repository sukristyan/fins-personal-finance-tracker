import { removeToken } from '../../services/tokens'

export default userApi((event, db, user) => {
  removeToken(db, user.id, routeId(event))
  return { ok: true }
})
