export const walletTypes = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-wallet' } as const
export const txTypes = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' } as const
export const frequencies = { daily: 'Setiap hari', weekly: 'Setiap minggu', monthly: 'Setiap bulan', yearly: 'Setiap tahun' } as const
const compactFmt = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
export const compact = (n: number) => compactFmt.format(n)
