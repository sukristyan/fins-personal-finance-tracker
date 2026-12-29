import { importSchema } from '#shared/schemas'
import { importCsv } from '../services/csv'

export default userApi(async (event, db, user) => importCsv(db, user.id, (await readValid(event, importSchema)).csv))
