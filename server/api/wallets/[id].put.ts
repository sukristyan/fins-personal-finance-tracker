import { walletSchema } from '#shared/schemas'
import { updateWallet } from '../../services/wallets'

export default userApi(async (event, db, user) => updateWallet(db, user.id, routeId(event), await readValid(event, walletSchema)))
