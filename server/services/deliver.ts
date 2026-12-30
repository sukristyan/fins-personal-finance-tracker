import type { ChannelType } from '#shared/notifications'

type Reply = { ok: boolean; status: number; text: string; json: { ok?: boolean; status?: number; message?: string; description?: string } }
interface Service {
  request: (secret: string, to: string, text: string) => { url: string; body: object | string; headers?: Record<string, string> }
  /** Kosong berarti terkirim. */
  problem?: (r: Reply) => string
}
const escapeTags = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const services: Record<ChannelType, Service> = {
  whatsapp: {
    request: (secret, to, text) => ({
      url: 'https://api.wangsaf.com/v1/chat/send-text', headers: { 'Api-Key': secret },
      body: { target: to.includes('@') ? to : `${to}@s.whatsapp.net`, message: text },
    }),
    // Wangsaf menjawab HTTP 200 untuk API key yang salah; yang menentukan adalah `status` di isinya.
    problem({ status, json }) {
      const code = json.status ?? status
      if (code === 200) return ''
      if (code === 401) return 'API key Wangsaf tidak dikenal'
      if (code === 400) return 'Ditolak Wangsaf. Cek saldo token dan pastikan perangkatnya tersambung.'
      return `Ditolak Wangsaf (${code}) ${json.message ?? ''}`
    },
  },
  telegram: {
    request: (secret, to, text) => ({ url: `https://api.telegram.org/bot${secret}/sendMessage`, body: { chat_id: to, text } }),
    problem: ({ status, json }) => (json.ok ? '' : status === 401 || status === 404 ? 'Token bot Telegram salah' : `Ditolak Telegram: ${json.description ?? status}`),
  },
  slack: { request: (secret, _to, text) => ({ url: secret, body: { text: escapeTags(text) } }) },
  discord: { request: (secret, _to, text) => ({ url: secret, body: { content: text, allowed_mentions: { parse: [] } } }) },
  google_chat: { request: (secret, _to, text) => ({ url: secret, body: { text: escapeTags(text) } }) },
  ntfy: { request: (_secret, to, text) => ({ url: `https://ntfy.sh/${to}`, body: text, headers: { Title: 'Fins' } }) },
}

/** Mengirim satu pesan. Hasilnya pesan kesalahan untuk pengguna, atau teks kosong bila berhasil. */
export async function deliver(channel: { type: ChannelType; secret: string }, to: string, message: string, post = fetch): Promise<string> {
  const { request, problem } = services[channel.type]
  // Batas terkecil ada di Discord: 2.000 huruf.
  const { url, body, headers } = request(channel.secret, to, message.slice(0, 1900))
  const plain = typeof body === 'string'
  try {
    const res = await post(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { 'Content-Type': plain ? 'text/plain; charset=utf-8' : 'application/json', ...headers },
      body: plain ? body : JSON.stringify(body),
    })
    const text = (await res.text()).slice(0, 2000)
    let json: Reply['json'] = {}
    try { json = Object(JSON.parse(text)) } catch { /* Slack menjawab teks biasa. */ }
    if (problem) return problem({ ok: res.ok, status: res.status, text, json }).trim().slice(0, 200)
    if (res.ok) return ''
    return res.status === 404 || res.status === 403 || res.status === 401 ? 'Webhook tidak ditemukan atau sudah dicabut' : `Ditolak (HTTP ${res.status})`
  } catch {
    // Pesan aslinya bisa memuat alamat berisi token, jadi tidak diteruskan.
    return 'Tidak bisa terhubung ke layanannya'
  }
}
