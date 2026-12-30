import { listInvestments } from '../../services/investments'

export default userApi((_event, db, user) => listInvestments(db, user.id))
