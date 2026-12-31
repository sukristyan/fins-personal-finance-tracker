import { loginSchema } from '#shared/schemas'
import { login } from '../../services/auth'
import { relock } from '../../services/lock'

export default publicApi(async (event, db) => {
  const input = await readValid(event, loginSchema)
  const key = `${clientIp(event)}|${input.email}`
  loginLimiter.check(key)
  try {
    const { user, token } = login(db, input)
    loginLimiter.clear(key)
    startSession(event, token)
    relock(db, token, lockCookie(event))
    return user
  } catch (e) {
    loginLimiter.fail(key)
    throw e
  }
})
