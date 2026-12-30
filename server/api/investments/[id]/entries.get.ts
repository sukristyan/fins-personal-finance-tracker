import { listInvestmentEntries } from '../../../services/investments'

export default userApi((event, db, user) => listInvestmentEntries(db, user.id, routeId(event)))
