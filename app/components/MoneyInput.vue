<script setup lang="ts">
const props = defineProps<{ signed?: boolean }>()
const value = defineModel<number | null>({ required: true })
const format = (n: number | null) => (n === null ? '' : n.toLocaleString('id-ID'))
const text = ref(format(value.value))
watch(value, (v) => { if (v !== toNumber(text.value)) text.value = format(v) })

function toNumber(s: string): number | null {
  const digits = s.replace(/\D/g, '').slice(0, 13)
  if (!digits) return null
  return props.signed && s.trim().startsWith('-') ? -Number(digits) : Number(digits)
}
async function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const digitsAfter = el.value.slice(el.selectionStart ?? el.value.length).replace(/\D/g, '').length
  value.value = toNumber(el.value)
  text.value = props.signed && el.value.trim() === '-' ? '-' : format(value.value)
  await nextTick()
  el.value = text.value
  let pos = text.value.length
  for (let left = digitsAfter; left > 0 && pos > 0; pos--) if (/\d/.test(text.value[pos - 1]!)) left--
  el.setSelectionRange(pos, pos)
}
</script>

<template>
  <span class="relative block">
    <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">Rp</span>
    <input :value="text" class="input pl-10! tabular-nums" :inputmode="signed ? 'text' : 'numeric'" autocomplete="off" placeholder="0" @input="onInput">
  </span>
</template>
