import { todayJakarta } from '#shared/dates'
import { getDashboard } from '../services/reports'

export default userApi((_event, db, user) => getDashboard(db, user.id, todayJakarta()))
