import { lockState } from '../../services/lock'

export default userApi((event, db, user) => ({ ...user, lock: lockState(db, sessionToken(event)) }), { whileLocked: true })
