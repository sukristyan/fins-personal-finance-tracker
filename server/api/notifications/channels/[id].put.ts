import { notifyChannelUpdateSchema } from '#shared/schemas'
import { updateChannel } from '../../../services/notifications'

export default userApi(async (event, db, user) => updateChannel(db, user.id, routeId(event), await readValid(event, notifyChannelUpdateSchema)))
