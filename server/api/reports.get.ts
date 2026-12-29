import { rangeSchema } from '#shared/schemas'
import { getReport } from '../services/reports'

export default userApi((event, db, user) => getReport(db, user.id, queryValid(event, rangeSchema)))
