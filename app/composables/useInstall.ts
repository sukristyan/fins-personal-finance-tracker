interface InstallPrompt extends Event { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
let ready: InstallPrompt | undefined

/** Browser hanya sekali menawarkan pemasangan, jadi tawarannya disimpan sampai tombolnya ditekan. */
export function listenInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    ready = e as InstallPrompt
  })
  window.addEventListener('appinstalled', () => { ready = undefined })
}

export const useInstallHelp = () => useState('install-help', () => false)
/** Memasang langsung bila browser mendukung; selain itu (misalnya iPhone) menampilkan caranya. */
export async function installApp() {
  const help = useInstallHelp()
  const offer = ready
  ready = undefined
  if (offer) await offer.prompt()
  else help.value = true
}
