import { categoryUpdateSchema } from '#shared/schemas'
import { updateCategory } from '../../services/categories'

export default userApi(async (event, db, user) => updateCategory(db, user.id, routeId(event), await readValid(event, categoryUpdateSchema)))
