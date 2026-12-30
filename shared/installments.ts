import { addPeriod } from './dates'

export interface Installment { number: number; dueDate: string; amount: number; paid: number }
export const MAX_TENOR = 360

/** Jadwal tagihan bulanan. Pembayaran melunasi tagihan paling lama dulu. */
export function installments(d: { amount: number; paid: number; dueDate: string | null; tenor: number }): Installment[] {
  if (!d.dueDate) return []
  // Bila tidak habis dibagi, tagihan dibulatkan ke rupiah dan selisihnya masuk tagihan terakhir.
  const even = Math.floor(d.amount / d.tenor)
  const each = d.amount % d.tenor === 0 ? even : Math.floor(even / 100) * 100 || even
  const day = Number(d.dueDate.slice(8))
  const list: Installment[] = []
  let dueDate = d.dueDate
  let left = d.paid
  for (let number = 1; number <= d.tenor; number++) {
    const amount = number === d.tenor ? d.amount - each * (d.tenor - 1) : each
    const paid = Math.min(left, amount)
    left -= paid
    list.push({ number, dueDate, amount, paid })
    dueDate = addPeriod(dueDate, 'monthly', day)
  }
  return list
}
