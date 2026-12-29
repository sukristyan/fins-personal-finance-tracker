import { listDebts } from '../../services/debts'

export default userApi((_event, db, user) => listDebts(db, user.id))
