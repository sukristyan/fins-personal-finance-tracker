import { todayJakarta } from '#shared/dates'
import { transactionFilterSchema } from '#shared/schemas'
import { exportCsv } from '../services/csv'

export default userApi((event, db, user) => {
  const csv = exportCsv(db, user.id, queryValid(event, transactionFilterSchema))
  setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="transaksi-${todayJakarta()}.csv"`)
  return `\uFEFF${csv}` // BOM agar Excel membaca UTF-8 dengan benar
})
