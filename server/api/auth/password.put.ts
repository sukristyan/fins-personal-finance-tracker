import { passwordSchema } from '#shared/schemas'
import { changePassword } from '../../services/auth'

export default userApi(async (event, db, user) => {
  changePassword(db, user.id, await readValid(event, passwordSchema), sessionToken(event))
  return { ok: true }
})
