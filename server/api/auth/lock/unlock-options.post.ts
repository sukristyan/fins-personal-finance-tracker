import { unlockOptions } from '../../../services/lock'

export default userApi((event, db) => unlockOptions(db, sessionToken(event), siteOrigin(event)), { whileLocked: true })
