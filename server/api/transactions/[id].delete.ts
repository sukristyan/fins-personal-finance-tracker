import { removeTransaction } from '../../services/transactions'

export default userApi((event, db, user) => {
  removeTransaction(db, user.id, routeId(event))
  return { ok: true }
})
