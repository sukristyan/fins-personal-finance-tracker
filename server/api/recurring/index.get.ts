import { listRecurring } from '../../services/recurring'

export default userApi((_event, db, user) => listRecurring(db, user.id))
