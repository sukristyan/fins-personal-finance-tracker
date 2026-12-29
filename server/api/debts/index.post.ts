import { debtSchema } from '#shared/schemas'
import { createDebt } from '../../services/debts'

export default userApi(async (event, db, user) => createDebt(db, user.id, await readValid(event, debtSchema)))
