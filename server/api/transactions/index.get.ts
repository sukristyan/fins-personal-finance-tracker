import { transactionFilterSchema } from '#shared/schemas'
import { listTransactions } from '../../services/transactions'

export default userApi((event, db, user) => listTransactions(db, user.id, queryValid(event, transactionFilterSchema)))
