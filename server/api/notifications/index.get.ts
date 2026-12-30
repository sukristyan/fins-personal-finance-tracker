import { listNotifications } from '../../services/notifications'

export default userApi((_event, db, user) => listNotifications(db, user.id))
