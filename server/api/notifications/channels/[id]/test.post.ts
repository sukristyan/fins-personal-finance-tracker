import { testChannel } from '../../../../services/notifications'

export default userApi((event, db, user) => testChannel(db, user.id, routeId(event)))
