import { removeInvestment } from '../../services/investments'

export default userApi((event, db, user) => {
  removeInvestment(db, user.id, routeId(event))
  return { ok: true }
})
