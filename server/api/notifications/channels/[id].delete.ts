import { removeChannel } from '../../../services/notifications'

export default userApi((event, db, user) => {
  removeChannel(db, user.id, routeId(event))
  return { ok: true }
})
