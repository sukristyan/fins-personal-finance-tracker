import { removeCategory } from '../../services/categories'

export default userApi((event, db, user) => {
  removeCategory(db, user.id, routeId(event))
  return { ok: true }
})
