import { tokenSchema } from '#shared/schemas'
import { createToken } from '../../services/tokens'

export default userApi(async (event, db, user) => createToken(db, user.id, await readValid(event, tokenSchema)))
