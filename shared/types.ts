import type { Frequency } from './dates'
import type { Installment } from './installments'
import type { ChannelType, ReminderKind } from './notifications'

export type FlowType = 'income' | 'expense'
export type TxType = FlowType | 'transfer'
export interface User { id: number; name: string; email: string; avatar: string | null }
/** off: tidak dipasang, on: terpasang dan sedang terbuka, locked: menunggu Face ID. */
export type LockState = 'off' | 'on' | 'locked'
export interface ApiToken { id: number; name: string; canWrite: boolean; createdAt: number; lastUsedAt: number | null }
export interface Wallet { id: number; name: string; type: 'cash' | 'bank' | 'ewallet'; initialBalance: number; archived: boolean; balance: number }
export interface Category { id: number; name: string; type: FlowType; color: string }
export interface Transaction {
  id: number; type: TxType; amount: number; date: string; note: string
  walletId: number; walletName: string
  toWalletId: number | null; toWalletName: string | null
  categoryId: number | null; categoryName: string | null; categoryColor: string | null
}
export interface Budget {
  id: number; categoryId: number; categoryName: string; categoryColor: string; month: string
  amount: number; spent: number; percent: number; status: 'ok' | 'warning' | 'over'
}
export interface Goal { id: number; name: string; targetAmount: number; deadline: string | null; saved: number; percent: number }
export interface Entry { id: number; amount: number; date: string }
export interface Debt {
  id: number; kind: 'debt' | 'receivable'; person: string; amount: number; dueDate: string | null; note: string
  paid: number; remaining: number; settled: boolean
  tenor: number; installments: Installment[]; nextDue: string | null
}
export type InvestmentKind = 'savings' | 'deposit' | 'mutual_fund' | 'stock' | 'bond' | 'gold' | 'crypto' | 'other'
export interface Investment {
  id: number; name: string; platform: string; kind: InvestmentKind; note: string
  value: number; deposited: number; withdrawn: number; gain: number; gainPercent: number; valuedAt: string | null
}
export interface InvestmentEntry extends Entry { type: 'deposit' | 'withdraw' | 'value' }
export interface Recurring {
  id: number; type: FlowType; amount: number; walletId: number; walletName: string; categoryId: number; categoryName: string
  note: string; frequency: Frequency; nextDate: string; endDate: string | null; active: boolean
}
export interface NotifyChannel { id: number; name: string; type: ChannelType; recipients: string; active: boolean; secretHint: string }
export interface NotifyRule { id: number; kind: ReminderKind; days: number[]; hour: number; template: string; active: boolean; channelIds: number[] }
export interface NotifyLog { id: number; title: string; channelName: string; recipient: string; ok: boolean; error: string; at: number }
export interface NotifyOverview { channels: NotifyChannel[]; rules: NotifyRule[]; log: NotifyLog[] }
export interface CategoryTotal { id: number; name: string; color: string; type: FlowType; total: number }
export interface MonthTotal { month: string; income: number; expense: number }
export interface Report { income: number; expense: number; net: number; byCategory: CategoryTotal[]; byMonth: MonthTotal[] }
export interface Dashboard {
  totalBalance: number; totalInvestments: number; month: { income: number; expense: number }; trend: MonthTotal[]
  byCategory: CategoryTotal[]; recent: Transaction[]; budgetAlerts: Budget[]
}
