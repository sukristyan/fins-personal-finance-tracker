import { notifyChannelSchema } from '#shared/schemas'
import { createChannel } from '../../../services/notifications'

export default userApi(async (event, db, user) => createChannel(db, user.id, await readValid(event, notifyChannelSchema)))
