import { profileSchema } from '#shared/schemas'
import { updateProfile } from '../../services/auth'

export default userApi(async (event, db, user) => updateProfile(db, user.id, await readValid(event, profileSchema)))
