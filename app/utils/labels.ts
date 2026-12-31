import type { InvestmentKind } from '#shared/types'

/** Untuk SegTabs. */
export const toOptions = <K extends string>(labels: Record<K, string>) => Object.entries(labels) as [K, string][]

export const walletTypes = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-wallet' } as const
export const txTypes = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' } as const
export const frequencies = { daily: 'Setiap hari', weekly: 'Setiap minggu', monthly: 'Setiap bulan', yearly: 'Setiap tahun' } as const
export const investmentKinds: Record<InvestmentKind, string> = {
  savings: 'Tabungan', deposit: 'Deposito', mutual_fund: 'Reksa dana', stock: 'Saham', bond: 'Obligasi', gold: 'Emas', crypto: 'Kripto', other: 'Lainnya',
}
