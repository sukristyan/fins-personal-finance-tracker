import { removeBudget } from '../../services/budgets'

export default userApi((event, db, user) => {
  removeBudget(db, user.id, routeId(event))
  return { ok: true }
})
