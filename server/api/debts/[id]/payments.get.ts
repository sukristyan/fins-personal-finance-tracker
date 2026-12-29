import { listDebtPayments } from '../../../services/debts'

export default userApi((event, db, user) => listDebtPayments(db, user.id, routeId(event)))
