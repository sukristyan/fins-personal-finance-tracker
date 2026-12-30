<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { dayLabel, defaultTemplates, MAX_REMINDER_DAYS, reminderKinds, renderTemplate, samples, templateVariables, unknownVariables, type ReminderKind } from '#shared/notifications'
import type { NotifyChannel, NotifyRule } from '#shared/types'

const props = defineProps<{ item: NotifyRule | null; channels: NotifyChannel[] }>()
const open = defineModel<boolean>('open', { required: true })
const { busy, error, run } = useAction()
const form = reactive({ kind: 'debt' as ReminderKind, days: [] as number[], hour: 8, channelIds: [] as number[], custom: false, template: '', active: true })
const other = ref<number | ''>('')
const area = ref<HTMLTextAreaElement>()
watch(open, (now) => {
  if (!now) return
  error.value = ''
  other.value = ''
  const r = props.item
  Object.assign(form, {
    kind: r?.kind ?? 'debt', days: [...(r?.days ?? [3, 1])], hour: r?.hour ?? 8, active: r?.active ?? true,
    channelIds: [...(r?.channelIds ?? (props.channels.length === 1 ? [props.channels[0]!.id] : []))],
    custom: !!r?.template, template: r?.template || defaultTemplates[r?.kind ?? 'debt'],
  })
}, { flush: 'sync' })
// Teks yang belum disentuh ikut berganti sesuai jenisnya.
watch(() => form.kind, (now, old) => { if (form.template === defaultTemplates[old]) form.template = defaultTemplates[now] }, { flush: 'sync' })

const choices = computed(() => [...new Set([0, 1, 2, 3, 7, 14, 30, ...form.days])].sort((a, b) => a - b))
const toggle = (list: number[], n: number) => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n])
function addOther() {
  const n = Number(other.value)
  if (other.value === '' || !Number.isInteger(n) || n < 0 || n > MAX_REMINDER_DAYS) return
  if (!form.days.includes(n)) form.days.push(n)
  other.value = ''
}
async function insert(name: string) {
  const el = area.value
  const from = el?.selectionStart ?? form.template.length
  const text = `{${name}}`
  form.template = form.template.slice(0, from) + text + form.template.slice(el?.selectionEnd ?? from)
  await nextTick()
  el?.focus()
  el?.setSelectionRange(from + text.length, from + text.length)
}
const unknown = computed(() => (form.custom ? unknownVariables(form.kind, form.template) : []))
const preview = computed(() => renderTemplate(form.custom ? form.template : defaultTemplates[form.kind], samples[form.kind]))
const save = () => run(async () => {
  addOther()
  const id = props.item?.id
  const { custom, ...rest } = form
  await send(id ? 'PUT' : 'POST', `/api/notifications/rules${id ? `/${id}` : ''}`, { ...rest, template: custom && form.template.trim() !== defaultTemplates[form.kind] ? form.template : '' })
  open.value = false
  toast('Pengingat disimpan')
  await refreshNuxtData()
})
</script>

<template>
  <AppModal v-model:open="open" :title="item ? 'Ubah pengingat' : 'Tambah pengingat'">
    <form class="flex flex-col gap-5" method="post" @submit.prevent="save">
      <label class="field">Yang diingatkan<select v-model="form.kind" class="input"><option v-for="(l, k) in reminderKinds" :key="k" :value="k">{{ l }}</option></select></label>
      <fieldset class="min-w-0">
        <legend class="mb-1.5 text-sm font-medium">Ingatkan</legend>
        <div class="flex flex-wrap gap-2">
          <button v-for="d in choices" :key="d" type="button" class="chip" :aria-pressed="form.days.includes(d)" @click="form.days = toggle(form.days, d)">{{ dayLabel(d) }}</button>
        </div>
        <div class="mt-2 flex items-center gap-2 text-sm">
          <input v-model.number="other" type="number" inputmode="numeric" min="0" :max="MAX_REMINDER_DAYS" class="input w-20!" aria-label="Jumlah hari lain" placeholder="5" @keydown.enter.prevent="addOther">
          <span class="text-muted">hari sebelum</span>
          <button type="button" class="btn" :disabled="other === ''" @click="addOther"><Plus class="size-4" />Tambah</button>
        </div>
      </fieldset>
      <label class="field">Jam kirim (WIB)<select v-model="form.hour" class="input"><option v-for="h in 24" :key="h" :value="h - 1">{{ String(h - 1).padStart(2, '0') }}.00</option></select></label>
      <fieldset class="min-w-0">
        <legend class="mb-1.5 text-sm font-medium">Kirim ke</legend>
        <div class="flex flex-wrap gap-2">
          <button v-for="c in channels" :key="c.id" type="button" class="chip" :aria-pressed="form.channelIds.includes(c.id)" @click="form.channelIds = toggle(form.channelIds, c.id)">{{ c.name }}{{ c.active ? '' : ' (mati)' }}</button>
        </div>
      </fieldset>
      <div class="flex flex-col gap-3">
        <SegTabs v-model="form.custom" :options="[[false, 'Teks bawaan'], [true, 'Tulis sendiri']]" label="Isi pesan" />
        <template v-if="form.custom">
          <textarea ref="area" v-model="form.template" class="input py-2.5 leading-relaxed" rows="5" maxlength="1000" required aria-label="Teks pesan" />
          <div class="flex flex-wrap items-center gap-1.5"><span class="text-xs text-muted">Sisipkan:</span><button v-for="v in templateVariables[form.kind]" :key="v" type="button" class="chip chip-small" @click="insert(v)">{{ v }}</button></div>
          <p v-if="unknown.length" class="text-xs text-danger">{{ unknown.join(', ') }} tidak dikenal untuk jenis ini.</p>
        </template>
        <div class="rounded-lg bg-sunken p-3">
          <p class="mb-1 text-xs text-muted">Contoh pesan</p>
          <p class="text-sm wrap-anywhere whitespace-pre-wrap">{{ preview }}</p>
        </div>
      </div>
      <label v-if="item" class="flex min-h-11 items-center gap-2 text-sm"><input v-model="form.active" type="checkbox" class="size-4 accent-brand">Aktif</label>
      <FormActions :busy="busy" :error="error" @cancel="open = false" />
    </form>
  </AppModal>
</template>
