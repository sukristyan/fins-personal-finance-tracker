import { goalSchema } from '#shared/schemas'
import { createGoal } from '../../services/goals'

export default userApi(async (event, db, user) => createGoal(db, user.id, await readValid(event, goalSchema)))
