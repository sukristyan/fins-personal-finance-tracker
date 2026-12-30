import { investmentSchema } from '#shared/schemas'
import { updateInvestment } from '../../services/investments'

export default userApi(async (event, db, user) => updateInvestment(db, user.id, routeId(event), await readValid(event, investmentSchema)))
