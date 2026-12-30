import { removeRule } from '../../../services/notifications'

export default userApi((event, db, user) => {
  removeRule(db, user.id, routeId(event))
  return { ok: true }
})
