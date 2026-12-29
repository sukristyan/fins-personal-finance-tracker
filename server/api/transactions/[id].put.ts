import { transactionSchema } from '#shared/schemas'
import { updateTransaction } from '../../services/transactions'

export default userApi(async (event, db, user) => updateTransaction(db, user.id, routeId(event), await readValid(event, transactionSchema)))
