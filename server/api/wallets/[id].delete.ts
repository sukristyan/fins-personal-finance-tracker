import { removeWallet } from '../../services/wallets'

export default userApi((event, db, user) => {
  removeWallet(db, user.id, routeId(event))
  return { ok: true }
})
