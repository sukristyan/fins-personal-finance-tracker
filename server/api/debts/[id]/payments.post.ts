import { debtPaymentSchema } from '#shared/schemas'
import { addDebtPayment } from '../../../services/debts'

export default userApi(async (event, db, user) => addDebtPayment(db, user.id, routeId(event), await readValid(event, debtPaymentSchema)))
