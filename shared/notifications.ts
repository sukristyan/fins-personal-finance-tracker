export type ReminderKind = 'debt' | 'receivable' | 'bill' | 'income'
export type ChannelType = 'whatsapp' | 'telegram' | 'slack' | 'discord' | 'google_chat' | 'ntfy'

export const MAX_RECIPIENTS = 20
export const MAX_REMINDER_DAYS = 365
export const reminderKinds: Record<ReminderKind, string> = {
  debt: 'Utang saya', receivable: 'Piutang', bill: 'Tagihan berulang', income: 'Pemasukan berulang',
}

const debtVariables = ['nama', 'jumlah', 'tanggal', 'hari', 'cicilan', 'sisa', 'catatan']
const recurringVariables = ['nama', 'jumlah', 'tanggal', 'hari', 'dompet', 'kategori', 'catatan']
export const templateVariables: Record<ReminderKind, string[]> = {
  debt: debtVariables, receivable: debtVariables, bill: recurringVariables, income: recurringVariables,
}
export const defaultTemplates: Record<ReminderKind, string> = {
  debt: '⏰ Utang ke {nama} jatuh tempo {hari} ({tanggal}).\nYang harus dibayar: {jumlah} ({cicilan})\nSisa utang: {sisa}',
  receivable: '⏰ Piutang dari {nama} jatuh tempo {hari} ({tanggal}).\nYang akan diterima: {jumlah} ({cicilan})\nSisa piutang: {sisa}',
  bill: '⏰ Tagihan {nama} jatuh tempo {hari} ({tanggal}).\nJumlah: {jumlah}\nDompet: {dompet}',
  income: '💰 Pemasukan {nama} dijadwalkan {hari} ({tanggal}).\nJumlah: {jumlah}\nDompet: {dompet}',
}
const debtSample = { nama: 'Budi', jumlah: 'Rp 500.000', tanggal: '10 Jan 2027', hari: '3 hari lagi', cicilan: 'tagihan ke-2 dari 6', sisa: 'Rp 2.500.000', catatan: 'cicilan motor' }
/** Contoh isi untuk pratinjau. */
export const samples: Record<ReminderKind, Record<string, string>> = {
  debt: debtSample,
  receivable: { ...debtSample, nama: 'Siti' },
  bill: { nama: 'Internet rumah', jumlah: 'Rp 350.000', tanggal: '10 Jan 2027', hari: '3 hari lagi', dompet: 'BCA', kategori: 'Tagihan', catatan: 'Internet rumah' },
  income: { nama: 'Gaji', jumlah: 'Rp 8.000.000', tanggal: '25 Jan 2027', hari: 'besok', dompet: 'BCA', kategori: 'Gaji', catatan: 'Gaji' },
}

export const dayLabel = (n: number) => (n === 0 ? 'Hari H' : `${n} hari sebelum`)
export const daysLeft = (n: number) => (n === 0 ? 'hari ini' : n === 1 ? 'besok' : `${n} hari lagi`)
export const renderTemplate = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (raw, key: string) => values[key] ?? raw)
export const unknownVariables = (kind: ReminderKind, template: string) =>
  [...template.matchAll(/\{([^{}\n]*)\}/g)].filter((m) => !templateVariables[kind].includes(m[1]!)).map((m) => m[0])

interface ChannelSpec {
  label: string
  secret?: { label: string; pattern: RegExp; placeholder: string }
  /** Mengembalikan bentuk baku satu penerima, atau undefined bila tidak valid. */
  recipient?: { label: string; placeholder: string; parse: (line: string) => string | undefined }
  help: string
}
const matching = (pattern: RegExp) => (line: string) => (pattern.test(line) ? line : undefined)

export const channelSpecs: Record<ChannelType, ChannelSpec> = {
  whatsapp: {
    label: 'WhatsApp (Wangsaf)',
    secret: { label: 'API key perangkat', pattern: /^[\x21-\x7e]{8,300}$/, placeholder: 'Dari halaman Perangkat di dashboard Wangsaf' },
    recipient: {
      label: 'Nomor WhatsApp atau ID grup', placeholder: '081234567890\n6281298765432\n120363041234567890@g.us',
      parse(line) {
        if (/^\d[\d-]{5,40}@g\.us$/.test(line)) return line
        const digits = line.replace(/@s\.whatsapp\.net$/, '').replace(/[\s().+-]/g, '').replace(/^0/, '62').replace(/^8/, '628')
        return /^[1-9]\d{8,14}$/.test(digits) ? digits : undefined
      },
    },
    help: 'Dikirim lewat wangsaf.com. Tiap pesan ke tiap penerima memakai 3 token Wangsaf.',
  },
  telegram: {
    label: 'Telegram',
    secret: { label: 'Token bot', pattern: /^\d{5,15}:[\w-]{30,60}$/, placeholder: '123456789:AA...' },
    recipient: { label: 'Chat ID', placeholder: '123456789\n-1001234567890\n@namakanal', parse: matching(/^(-?\d{4,20}|@\w{4,32})$/) },
    help: 'Buat bot lewat @BotFather. Tiap penerima harus menekan Start di bot itu dulu, atau bot-nya dimasukkan ke grup.',
  },
  slack: {
    label: 'Slack',
    secret: { label: 'Webhook URL', pattern: /^https:\/\/hooks\.slack\.com\/services\/[\w/-]{5,200}$/, placeholder: 'https://hooks.slack.com/services/...' },
    help: 'Satu webhook mengirim ke satu channel Slack. Untuk channel lain, tambahkan satu lagi.',
  },
  discord: {
    label: 'Discord',
    secret: { label: 'Webhook URL', pattern: /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/, placeholder: 'https://discord.com/api/webhooks/...' },
    help: 'Buat di Discord: Edit Channel, Integrations, Webhooks.',
  },
  google_chat: {
    label: 'Google Chat',
    secret: { label: 'Webhook URL', pattern: /^https:\/\/chat\.googleapis\.com\/v1\/spaces\/[\w-]+\/messages\?[\w=&%.~-]+$/, placeholder: 'https://chat.googleapis.com/v1/spaces/...' },
    help: 'Buat di Google Chat: menu space, Apps & integrations, Webhooks.',
  },
  ntfy: {
    label: 'ntfy (push ke HP)',
    recipient: { label: 'Nama topik', placeholder: 'fins-galih-x7k2p9', parse: matching(/^[\w-]{6,64}$/) },
    help: 'Pasang aplikasi ntfy lalu ikuti topik yang sama. Siapa pun yang tahu nama topiknya bisa membaca, jadi pakai nama yang sulit ditebak.',
  },
}

/** Satu penerima per baris. Baris kosong dan yang sama dibuang. */
export function parseRecipients(type: ChannelType, text: string): { list: string[]; invalid: string[] } {
  const parse = channelSpecs[type].recipient?.parse
  const list = new Set<string>()
  const invalid: string[] = []
  if (parse) for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const ok = parse(line)
    if (ok) list.add(ok)
    else invalid.push(line)
  }
  return { list: [...list], invalid }
}
