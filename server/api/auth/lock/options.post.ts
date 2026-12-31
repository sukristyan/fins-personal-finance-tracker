import { enableOptions } from '../../../services/lock'

export default userApi((event, _db, user) => enableOptions(user, sessionToken(event), siteOrigin(event)))
