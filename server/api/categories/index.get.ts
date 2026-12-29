import { listCategories } from '../../services/categories'

export default userApi((_event, db, user) => listCategories(db, user.id))
