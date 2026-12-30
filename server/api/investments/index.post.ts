import { todayJakarta } from '#shared/dates'
import { investmentCreateSchema } from '#shared/schemas'
import { createInvestment } from '../../services/investments'

export default userApi(async (event, db, user) => createInvestment(db, user.id, await readValid(event, investmentCreateSchema), todayJakarta()))
