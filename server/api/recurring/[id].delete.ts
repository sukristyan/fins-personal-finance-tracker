import { removeRecurring } from '../../services/recurring'

export default userApi((event, db, user) => {
  removeRecurring(db, user.id, routeId(event))
  return { ok: true }
})
