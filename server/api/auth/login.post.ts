import { loginSchema } from '#shared/schemas'
import { login } from '../../services/auth'

export default publicApi(async (event, db) => {
  const input = await readValid(event, loginSchema)
  const key = `${getRequestIP(event) ?? ''}|${input.email}`
  loginLimiter.check(key)
  try {
    const { user, token } = login(db, input)
    loginLimiter.clear(key)
    startSession(event, token)
    return user
  } catch (e) {
    loginLimiter.fail(key)
    throw e
  }
})
