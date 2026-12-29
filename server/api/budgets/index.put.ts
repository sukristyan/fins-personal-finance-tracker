import { budgetSchema } from '#shared/schemas'
import { upsertBudget } from '../../services/budgets'

export default userApi(async (event, db, user) => upsertBudget(db, user.id, await readValid(event, budgetSchema)))
