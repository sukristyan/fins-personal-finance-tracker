import { registerSchema } from '#shared/schemas'
import { login, register } from '../../services/auth'

export default publicApi(async (event, db) => {
  const input = await readValid(event, registerSchema)
  register(db, input)
  const { user, token } = login(db, input)
  startSession(event, token)
  return user
})
