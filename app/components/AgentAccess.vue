<script setup lang="ts">
import { Copy, Trash2 } from 'lucide-vue-next'
import { formatDate, todayJakarta } from '#shared/dates'
import type { ApiToken } from '#shared/types'

const { data: tokens, refresh } = await useFetch<ApiToken[]>('/api/tokens')
const remove = useRemove()
const form = reactive({ name: '', canWrite: true })
const created = ref<{ token: string; url: string } | null>(null)
const { busy, error, run } = useAction()
const create = () => run(async () => {
  const { token } = await send<{ token: string }>('POST', '/api/tokens', form)
  created.value = { token, url: `${location.origin}/api/mcp` }
  form.name = ''
  await refresh()
})
const day = (ms: number) => formatDate(todayJakarta(new Date(ms)))
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Disalin')
  } catch {
    toast('Tidak bisa menyalin otomatis. Pilih teksnya lalu salin manual.', true)
  }
}
</script>

<template>
  <section class="card flex flex-col gap-4 p-5">
    <div>
      <h2>Akses agen AI</h2>
      <p class="mt-1 text-sm text-muted">Sambungkan Hermes atau agen lain lewat MCP. Data yang dibaca agen ikut terkirim ke penyedia model AI yang dipakainya.</p>
    </div>
    <ul v-if="tokens?.length" class="divide-y divide-line">
      <li v-for="t in tokens" :key="t.id" class="flex items-center gap-3 py-2">
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold">{{ t.name }}</p>
          <p class="text-xs text-muted">{{ t.canWrite ? 'Baca, catat, ubah, hapus' : 'Hanya baca' }} · {{ t.lastUsedAt ? `terakhir dipakai ${day(t.lastUsedAt)}` : 'belum pernah dipakai' }}</p>
        </div>
        <button class="btn-icon" :aria-label="`Hapus token ${t.name}`" title="Hapus" @click="remove(`/api/tokens/${t.id}`, `token ${t.name}`, 'Agen yang memakai token ini langsung kehilangan akses.')"><Trash2 class="size-4.5" /></button>
      </li>
    </ul>
    <div v-if="created" role="status" class="flex flex-col gap-3 rounded-lg bg-sunken p-4 text-sm">
      <p class="font-semibold">Salin token ini sekarang. Token tidak akan ditampilkan lagi.</p>
      <div v-for="[label, value] in [['Token', created.token], ['Alamat MCP', created.url]]" :key="label" class="flex items-center gap-2">
        <div class="min-w-0 flex-1"><p class="text-xs text-muted">{{ label }}</p><code class="break-all">{{ value }}</code></div>
        <button type="button" class="btn-icon" :aria-label="`Salin ${label}`" :title="`Salin ${label}`" @click="copy(value!)"><Copy class="size-4.5" /></button>
      </div>
      <button type="button" class="btn self-start" @click="created = null">Sudah disalin</button>
    </div>
    <form class="flex flex-col gap-4" method="post" @submit.prevent="create">
      <label class="field">Nama agen<input v-model="form.name" class="input" maxlength="60" placeholder="Hermes" autocomplete="off" required></label>
      <div class="seg" role="group" aria-label="Hak akses">
        <button type="button" :aria-pressed="form.canWrite" @click="form.canWrite = true">Baca, catat, ubah, hapus</button>
        <button type="button" :aria-pressed="!form.canWrite" @click="form.canWrite = false">Hanya baca</button>
      </div>
      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
      <button class="btn btn-primary self-start" :disabled="busy">Buat token</button>
    </form>
  </section>
</template>
