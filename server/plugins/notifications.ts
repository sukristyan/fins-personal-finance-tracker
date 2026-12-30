import { useDb } from '../db'
import { runReminders } from '../services/notifications'

export default defineNitroPlugin((nitro) => {
  if (import.meta.prerender) return
  let running = false
  const run = async () => {
    if (running) return
    running = true
    try {
      await runReminders(useDb())
    } catch (e) {
      console.error('Gagal mengirim pengingat:', e)
    } finally {
      running = false
    }
  }
  // Tidak langsung saat menyala, supaya transaksi berulang hari ini tercatat dulu.
  const first = setTimeout(run, 5_000)
  const timer = setInterval(run, 60_000)
  nitro.hooks.hook('close', () => { clearTimeout(first); clearInterval(timer) })
})
