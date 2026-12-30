<script setup lang="ts">
import { channelSpecs, type ChannelType } from '#shared/notifications'
import type { NotifyChannel } from '#shared/types'

const props = defineProps<{ item: NotifyChannel | null }>()
const open = defineModel<boolean>('open', { required: true })
const { busy, error, run } = useAction()
const form = reactive({ type: 'whatsapp' as ChannelType, name: '', secret: '', recipients: '', active: true })
const spec = computed(() => channelSpecs[form.type])
watch(open, (now) => {
  if (!now) return
  error.value = ''
  const c = props.item
  Object.assign(form, { type: c?.type ?? 'whatsapp', name: c?.name ?? '', secret: '', recipients: c?.recipients ?? '', active: c?.active ?? true })
}, { flush: 'sync' })
const save = () => run(async () => {
  const id = props.item?.id
  // Jenis lain punya kolom sendiri; isian yang tidak tampil tidak ikut dikirim.
  await send(id ? 'PUT' : 'POST', `/api/notifications/channels${id ? `/${id}` : ''}`, { ...form, secret: spec.value.secret ? form.secret : '', recipients: spec.value.recipient ? form.recipients : '' })
  open.value = false
  toast('Channel disimpan')
  await refreshNuxtData()
})
</script>

<template>
  <AppModal v-model:open="open" :title="item ? 'Ubah channel' : 'Tambah channel'">
    <form class="flex flex-col gap-4" method="post" autocomplete="off" @submit.prevent="save">
      <label v-if="!item" class="field">Kirim lewat<select v-model="form.type" class="input"><option v-for="(s, k) in channelSpecs" :key="k" :value="k">{{ s.label }}</option></select></label>
      <p class="text-sm text-muted">{{ spec.help }}</p>
      <label class="field">Nama channel<input v-model="form.name" class="input" maxlength="60" required placeholder="Misalnya WA berdua"></label>
      <label v-if="spec.secret" class="field">{{ spec.secret.label }}
        <input v-model="form.secret" class="input" type="password" autocomplete="new-password" spellcheck="false" maxlength="500" :required="!item" :placeholder="item ? `Tersimpan (${item.secretHint})` : spec.secret.placeholder">
        <span v-if="item" class="text-xs font-normal text-muted">Kosongkan kalau tidak diganti.</span>
      </label>
      <label v-if="spec.recipient" class="field">{{ spec.recipient.label }}
        <textarea v-model="form.recipients" class="input py-2.5 leading-relaxed" rows="4" required spellcheck="false" :placeholder="spec.recipient.placeholder" />
        <span class="text-xs font-normal text-muted">Satu penerima per baris, tekan Enter untuk menambah. Maksimal 20.</span>
      </label>
      <label v-if="item" class="flex min-h-11 items-center gap-2 text-sm"><input v-model="form.active" type="checkbox" class="size-4 accent-brand">Aktif</label>
      <FormActions :busy="busy" :error="error" @cancel="open = false" />
    </form>
  </AppModal>
</template>
