import { removeDebt } from '../../services/debts'

export default userApi((event, db, user) => {
  removeDebt(db, user.id, routeId(event))
  return { ok: true }
})
