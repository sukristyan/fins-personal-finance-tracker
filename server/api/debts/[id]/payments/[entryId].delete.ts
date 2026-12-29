import { removeDebtPayment } from '../../../../services/debts'

export default userApi((event, db, user) => {
  removeDebtPayment(db, user.id, routeId(event), routeId(event, 'entryId'))
  return { ok: true }
})
