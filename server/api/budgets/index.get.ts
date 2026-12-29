import { monthQuerySchema } from '#shared/schemas'
import { listBudgets } from '../../services/budgets'

export default userApi((event, db, user) => listBudgets(db, user.id, queryValid(event, monthQuerySchema).month))
