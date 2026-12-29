import { categorySchema } from '#shared/schemas'
import { createCategory } from '../../services/categories'

export default userApi(async (event, db, user) => createCategory(db, user.id, await readValid(event, categorySchema)))
