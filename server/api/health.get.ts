export default publicApi((_event, db) => {
  db.prepare('SELECT 1 FROM users LIMIT 1').get()
  return { ok: true }
})
