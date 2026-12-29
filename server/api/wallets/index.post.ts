import { walletSchema } from '#shared/schemas'
import { createWallet } from '../../services/wallets'

export default userApi(async (event, db, user) => createWallet(db, user.id, await readValid(event, walletSchema)))
