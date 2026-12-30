import { removeInvestmentEntry } from '../../../../services/investments'

export default userApi((event, db, user) => {
  removeInvestmentEntry(db, user.id, routeId(event), routeId(event, 'entryId'))
  return { ok: true }
})
