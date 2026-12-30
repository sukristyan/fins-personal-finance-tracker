<script setup lang="ts">
import { Bell, Pencil, Plus, Send, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import { channelSpecs, dayLabel, reminderKinds } from '#shared/notifications'
import type { NotifyChannel, NotifyRule } from '#shared/types'

const { data, status, refresh } = useFetch('/api/notifications', instant('/api/notifications'))
const remove = useRemove()
const channelOpen = ref(false)
const channel = ref<NotifyChannel | null>(null)
const ruleOpen = ref(false)
const rule = ref<NotifyRule | null>(null)
const editChannel = (c: NotifyChannel | null) => { channel.value = c; channelOpen.value = true }
const editRule = (r: NotifyRule | null) => { rule.value = r; ruleOpen.value = true }

const channelNames = (r: NotifyRule) => data.value?.channels.filter((c) => r.channelIds.includes(c.id)).map((c) => c.name).join(', ')
const clock = (hour: number) => `${String(hour).padStart(2, '0')}.00`
const timeFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
const when = (ms: number) => `${formatDate(todayJakarta(new Date(ms)))} ${timeFmt.format(ms)}`
const summary = (c: NotifyChannel) => {
  const list = c.recipients.split('\n').filter(Boolean)
  return [channelSpecs[c.type].label, list.length === 1 ? list[0] : list.length ? `${list.length} penerima` : c.secretHint].join(' · ')
}

const testing = ref(0)
async function test(c: NotifyChannel) {
  if (testing.value) return
  testing.value = c.id
  try {
    const results = await send<{ recipient: string; error: string }[]>('POST', `/api/notifications/channels/${c.id}/test`)
    const failed = results.filter((r) => r.error)
    if (failed.length) toast(`${failed[0]!.recipient ? `${failed[0]!.recipient}: ` : ''}${failed[0]!.error}${failed.length > 1 ? ` (dan ${failed.length - 1} lagi gagal)` : ''}`, true)
    else toast(results.length > 1 ? `Tes terkirim ke ${results.length} penerima` : 'Tes terkirim')
  } catch (e) {
    toast(errorMessage(e), true)
  } finally {
    testing.value = 0
  }
}
</script>

<template>
  <div>
    <PageHeader title="Notifikasi" text="Dapat pesan sebelum utang, piutang, atau tagihan berulang jatuh tempo.">
      <button v-if="data?.channels.length" class="btn btn-primary" @click="editRule(null)"><Plus class="size-4" />Tambah pengingat</button>
    </PageHeader>
    <DataState skeleton="list" :status="status" :has-data="!!data" @retry="refresh()">
      <div v-if="data" class="flex flex-col gap-4">
        <section class="card overflow-hidden">
          <h2 class="px-4 pt-4 pb-2">Pengingat</h2>
          <ul v-if="data.rules.length" class="divide-y divide-line">
            <li v-for="r in data.rules" :key="r.id" class="flex items-center gap-1 py-3 pr-2 pl-4">
              <div class="min-w-0 flex-1">
                <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">{{ reminderKinds[r.kind] }}<span v-if="!r.active" class="badge bg-sunken text-muted">Berhenti</span></p>
                <p class="mt-1.5 flex flex-wrap gap-1"><span v-for="d in r.days" :key="d" class="badge bg-brand-soft text-ink">{{ dayLabel(d) }}</span></p>
                <p class="mt-1.5 text-xs text-muted">Pukul {{ clock(r.hour) }} WIB · {{ channelNames(r) }}<template v-if="r.template"> · teks sendiri</template></p>
              </div>
              <button class="btn-icon" :aria-label="`Ubah pengingat ${reminderKinds[r.kind]}`" @click="editRule(r)"><Pencil class="size-4" /></button>
              <button class="btn-icon btn-icon-danger -ml-2" :aria-label="`Hapus pengingat ${reminderKinds[r.kind]}`" @click="remove(`/api/notifications/rules/${r.id}`, 'pengingat ini', 'Riwayat pengirimannya ikut terhapus.')"><Trash2 class="size-4" /></button>
            </li>
          </ul>
          <div v-else class="flex flex-col items-start gap-3 px-4 pb-5">
            <p class="text-sm text-muted">{{ data.channels.length ? 'Channel sudah siap. Sekarang pilih apa yang mau diingatkan dan berapa hari sebelumnya.' : 'Mulai dengan menambahkan channel di bawah, lalu atur pengingatnya di sini.' }}</p>
            <button v-if="data.channels.length" class="btn" @click="editRule(null)"><Bell class="size-4" />Atur pengingat</button>
          </div>
        </section>

        <section class="card overflow-hidden">
          <div class="flex items-center justify-between gap-3 px-4 pt-3 pb-2"><h2>Channel</h2><button class="btn" @click="editChannel(null)"><Plus class="size-4" />Tambah channel</button></div>
          <ul v-if="data.channels.length" class="divide-y divide-line">
            <li v-for="c in data.channels" :key="c.id" class="flex items-center gap-1 py-2 pr-2 pl-4">
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-2"><span class="truncate text-sm font-semibold">{{ c.name }}</span><span v-if="!c.active" class="badge bg-sunken text-muted">Mati</span></p>
                <p class="truncate text-xs text-muted">{{ summary(c) }}</p>
              </div>
              <button class="btn-icon" :class="{ 'animate-pulse': testing === c.id }" :aria-label="`Kirim tes ke ${c.name}`" title="Kirim tes" :disabled="!!testing" @click="test(c)"><Send class="size-4" /></button>
              <button class="btn-icon -ml-2" :aria-label="`Ubah ${c.name}`" @click="editChannel(c)"><Pencil class="size-4" /></button>
              <button class="btn-icon btn-icon-danger -ml-2" :aria-label="`Hapus ${c.name}`" @click="remove(`/api/notifications/channels/${c.id}`, c.name)"><Trash2 class="size-4" /></button>
            </li>
          </ul>
          <p v-else class="px-4 pb-5 text-sm text-muted">Belum ada. Bisa WhatsApp, Telegram, Slack, Discord, Google Chat, atau ntfy.</p>
        </section>

        <section v-if="data.log.length" class="card overflow-hidden">
          <h2 class="px-4 pt-4 pb-2">Riwayat pengiriman</h2>
          <ul class="divide-y divide-line">
            <li v-for="l in data.log" :key="l.id" class="flex items-start gap-3 px-4 py-2.5">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold wrap-anywhere">{{ l.title }}</p>
                <p class="text-xs wrap-anywhere text-muted">{{ when(l.at) }} · {{ l.channelName }}<template v-if="l.recipient"> · {{ l.recipient }}</template></p>
                <p v-if="!l.ok" class="text-xs wrap-anywhere text-danger">{{ l.error }}</p>
              </div>
              <span class="badge" :class="l.ok ? 'bg-brand-soft text-ink' : 'bg-danger-soft text-danger'">{{ l.ok ? 'Terkirim' : 'Gagal' }}</span>
            </li>
          </ul>
        </section>
      </div>
    </DataState>
    <ChannelForm v-model:open="channelOpen" :item="channel" />
    <ReminderForm v-model:open="ruleOpen" :item="rule" :channels="data?.channels ?? []" />
  </div>
</template>
