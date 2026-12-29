import { removeGoal } from '../../services/goals'

export default userApi((event, db, user) => {
  removeGoal(db, user.id, routeId(event))
  return { ok: true }
})
