import { todayJakarta } from '#shared/dates'
import { recurringSchema } from '#shared/schemas'
import { runDue, updateRecurring } from '../../services/recurring'

export default userApi(async (event, db, user) => {
  const updated = updateRecurring(db, user.id, routeId(event), await readValid(event, recurringSchema))
  return { ...updated, recorded: runDue(db, todayJakarta(), user.id) }
})
