import { removeGoalEntry } from '../../../../services/goals'

export default userApi((event, db, user) => {
  removeGoalEntry(db, user.id, routeId(event), routeId(event, 'entryId'))
  return { ok: true }
})
