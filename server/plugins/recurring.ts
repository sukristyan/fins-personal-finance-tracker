import { todayJakarta } from '#shared/dates'
import { useDb } from '../db'
import { runDue } from '../services/recurring'

export default defineNitroPlugin((nitro) => {
  if (import.meta.prerender) return
  const run = () => {
    try {
      runDue(useDb(), todayJakarta())
    } catch (e) {
      console.error('Gagal mencatat transaksi berulang:', e)
    }
  }
  run()
  const timer = setInterval(run, 60 * 60_000)
  nitro.hooks.hook('close', () => clearInterval(timer))
})
