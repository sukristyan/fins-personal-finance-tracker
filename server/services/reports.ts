import { monthRange, shiftMonth } from '#shared/dates'
import type { CategoryTotal, Dashboard, MonthTotal, Report } from '#shared/types'
import type { Db } from '../db'
import { listBudgets } from './budgets'
import { listInvestments } from './investments'
import { listTransactions } from './transactions'
import { listWallets } from './wallets'

export function getReport(db: Db, userId: number, range: { from: string; to: string }): Report {
  const params = { userId, ...range }
  const rows = db.prepare(`
    SELECT substr(date, 1, 7) AS month,
      sum(CASE type WHEN 'income' THEN amount ELSE 0 END) AS income,
      sum(CASE type WHEN 'expense' THEN amount ELSE 0 END) AS expense
    FROM transactions WHERE user_id = @userId AND type <> 'transfer' AND date BETWEEN @from AND @to
    GROUP BY 1`).all(params) as MonthTotal[]
  const byCategory = db.prepare(`
    SELECT c.id, c.name, c.color, c.type, sum(t.amount) AS total
    FROM transactions t JOIN categories c ON c.id = t.category_id
    WHERE t.user_id = @userId AND t.date BETWEEN @from AND @to
    GROUP BY c.id ORDER BY total DESC, c.name`).all(params) as CategoryTotal[]

  const found = new Map(rows.map((r) => [r.month, r]))
  const byMonth: MonthTotal[] = []
  for (let m = range.from.slice(0, 7); m <= range.to.slice(0, 7); m = shiftMonth(m, 1)) {
    byMonth.push(found.get(m) ?? { month: m, income: 0, expense: 0 })
  }
  const income = rows.reduce((s, r) => s + r.income, 0)
  const expense = rows.reduce((s, r) => s + r.expense, 0)
  return { income, expense, net: income - expense, byCategory, byMonth }
}

export function getDashboard(db: Db, userId: number, today: string): Dashboard {
  const month = today.slice(0, 7)
  const current = getReport(db, userId, monthRange(month))
  return {
    totalBalance: listWallets(db, userId).reduce((s, w) => s + w.balance, 0),
    totalInvestments: listInvestments(db, userId).reduce((s, i) => s + i.value, 0),
    month: { income: current.income, expense: current.expense },
    trend: getReport(db, userId, { from: `${shiftMonth(month, -5)}-01`, to: monthRange(month).to }).byMonth,
    byCategory: current.byCategory.filter((c) => c.type === 'expense'),
    recent: listTransactions(db, userId, { perPage: 5 }).items,
    budgetAlerts: listBudgets(db, userId, month).filter((b) => b.status !== 'ok'),
  }
}
