import { debtSchema } from '#shared/schemas'
import { updateDebt } from '../../services/debts'

export default userApi(async (event, db, user) => updateDebt(db, user.id, routeId(event), await readValid(event, debtSchema)))
