export default defineNuxtPlugin(() => {
  listenInstall()
  if (import.meta.dev || !('serviceWorker' in navigator)) return
  onNuxtReady(() => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
})
