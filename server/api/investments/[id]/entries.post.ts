import { investmentEntrySchema } from '#shared/schemas'
import { addInvestmentEntry } from '../../../services/investments'

export default userApi(async (event, db, user) => addInvestmentEntry(db, user.id, routeId(event), await readValid(event, investmentEntrySchema)))
