import { goalEntrySchema } from '#shared/schemas'
import { addGoalEntry } from '../../../services/goals'

export default userApi(async (event, db, user) => addGoalEntry(db, user.id, routeId(event), await readValid(event, goalEntrySchema)))
