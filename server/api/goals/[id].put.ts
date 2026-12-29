import { goalSchema } from '#shared/schemas'
import { updateGoal } from '../../services/goals'

export default userApi(async (event, db, user) => updateGoal(db, user.id, routeId(event), await readValid(event, goalSchema)))
