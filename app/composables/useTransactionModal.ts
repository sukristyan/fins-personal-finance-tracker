import type { Transaction } from '#shared/types'

export const useTransactionModal = () =>
  useState<{ open: boolean; item: Transaction | null }>('tx-modal', () => ({ open: false, item: null }))
export function openTransaction(item: Transaction | null = null) {
  useTransactionModal().value = { open: true, item }
}
