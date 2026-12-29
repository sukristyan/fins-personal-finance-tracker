interface Toast { id: number; text: string; bad: boolean }
let nextId = 0

export const useToasts = () => useState<Toast[]>('toasts', () => [])
export function toast(text: string, bad = false) {
  const list = useToasts()
  const id = ++nextId
  list.value = [...list.value, { id, text, bad }]
  setTimeout(() => { list.value = list.value.filter((t) => t.id !== id) }, bad ? 7000 : 3500)
}

interface Confirm { title: string; text: string; action: string }
let answer: ((ok: boolean) => void) | undefined
export const useConfirmState = () => useState<Confirm | null>('confirm', () => null)
export function askConfirm(c: Confirm): Promise<boolean> {
  useConfirmState().value = c
  return new Promise((resolve) => { answer = resolve })
}
export function answerConfirm(ok: boolean) {
  useConfirmState().value = null
  answer?.(ok)
  answer = undefined
}

export function useRemove() {
  const nuxt = useNuxtApp()
  return async (url: string, name: string, text = 'Tindakan ini tidak bisa dibatalkan.') => {
    if (!(await askConfirm({ title: `Hapus ${name}?`, text, action: 'Hapus' }))) return
    await nuxt.runWithContext(async () => {
      try {
        await send('DELETE', url)
        toast('Berhasil dihapus')
        await refreshNuxtData()
      } catch (e) {
        toast(errorMessage(e), true)
      }
    })
  }
}
