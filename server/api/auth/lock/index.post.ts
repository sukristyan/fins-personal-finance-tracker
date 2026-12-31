import { lockNow } from '../../../services/lock'

export default userApi((event, db) => ({ lock: lockNow(db, sessionToken(event)) }), { whileLocked: true })
