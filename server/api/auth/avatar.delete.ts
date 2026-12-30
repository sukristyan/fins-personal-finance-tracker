import { removeAvatar } from '../../services/avatars'

export default userApi((_event, db, user) => removeAvatar(db, user.id))
