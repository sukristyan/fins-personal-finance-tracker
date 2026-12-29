import { transactionSchema } from '#shared/schemas'
import { createTransaction } from '../../services/transactions'

export default userApi(async (event, db, user) => createTransaction(db, user.id, await readValid(event, transactionSchema)))
