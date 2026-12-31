export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Disalin')
  } catch {
    toast('Tidak bisa menyalin otomatis. Pilih teksnya lalu salin manual.', true)
  }
}
