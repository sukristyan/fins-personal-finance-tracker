import { listTokens } from '../../services/tokens'

export default userApi((_event, db, user) => listTokens(db, user.id))
