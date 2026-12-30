import { notifyRuleSchema } from '#shared/schemas'
import { updateRule } from '../../../services/notifications'

export default userApi(async (event, db, user) => updateRule(db, user.id, routeId(event), await readValid(event, notifyRuleSchema)))
