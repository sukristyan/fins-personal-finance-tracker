import type Database from 'better-sqlite3'

const money = {
  wallets: 'initial_balance', recurring: 'amount', transactions: 'amount', budgets: 'amount',
  goals: 'target_amount', goal_entries: 'amount', debts: 'amount', debt_payments: 'amount',
}

/** Dijalankan berurutan di atas `schema`; nomor versinya disimpan di `user_version`. Jangan mengubah yang sudah dirilis. */
const steps: { name: string; run: (db: Database.Database) => void }[] = [
  // Jumlah berubah dari rupiah bulat menjadi sen.
  { name: 'sen', run: (db) => { for (const [table, column] of Object.entries(money)) db.exec(`UPDATE ${table} SET ${column} = ${column} * 100`) } },
  { name: 'tenor', run: (db) => db.exec('ALTER TABLE debts ADD COLUMN tenor INTEGER NOT NULL DEFAULT 1 CHECK (tenor > 0)') },
]

export function migrate(db: Database.Database, backup: (name: string) => void): void {
  const version = () => db.pragma('user_version', { simple: true }) as number
  for (let v = version(); v < steps.length; v++) {
    const step = steps[v]!
    if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) backup(step.name)
    db.transaction(() => {
      if (version() !== v) return
      step.run(db)
      db.pragma(`user_version = ${v + 1}`)
    }).immediate()
  }
}
