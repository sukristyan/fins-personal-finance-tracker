import { notifyRuleSchema } from '#shared/schemas'
import { createRule } from '../../../services/notifications'

export default userApi(async (event, db, user) => createRule(db, user.id, await readValid(event, notifyRuleSchema)))
