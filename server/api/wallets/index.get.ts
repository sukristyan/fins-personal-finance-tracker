import { listWallets } from '../../services/wallets'

export default userApi((_event, db, user) => listWallets(db, user.id))
