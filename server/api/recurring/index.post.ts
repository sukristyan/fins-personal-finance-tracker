import { todayJakarta } from '#shared/dates'
import { recurringSchema } from '#shared/schemas'
import { createRecurring, runDue } from '../../services/recurring'

export default userApi(async (event, db, user) => {
  const created = createRecurring(db, user.id, await readValid(event, recurringSchema))
  return { ...created, recorded: runDue(db, todayJakarta(), user.id) }
})
