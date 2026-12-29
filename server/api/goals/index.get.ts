import { listGoals } from '../../services/goals'

export default userApi((_event, db, user) => listGoals(db, user.id))
