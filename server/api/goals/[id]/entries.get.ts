import { listGoalEntries } from '../../../services/goals'

export default userApi((event, db, user) => listGoalEntries(db, user.id, routeId(event)))
