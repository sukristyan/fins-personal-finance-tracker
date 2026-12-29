<script setup lang="ts">
import { readTypedAmount } from '#shared/money'

const props = defineProps<{ signed?: boolean }>()
const value = defineModel<number | null>({ required: true })
const format = (n: number | null) => (n === null ? '' : n.toLocaleString('id-ID'))
const text = ref(format(value.value))
watch(value, (v) => { if (v !== toNumber(text.value)) text.value = format(v) })

const isNegative = (s: string) => !!props.signed && s.trim().startsWith('-')
function toNumber(s: string, pasted = false): number | null {
  const { value: n } = readTypedAmount(s, pasted)
  return n && isNegative(s) ? -n : n
}
async function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const digitsAfter = el.value.slice(el.selectionStart ?? el.value.length).replace(/\D/g, '').length
  const pasted = (e as InputEvent).inputType === 'insertFromPaste'
  value.value = toNumber(el.value, pasted)
  text.value = isNegative(el.value) && !value.value ? '-' : format(value.value) + readTypedAmount(el.value, pasted).decimals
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
    <input :value="text" class="input pl-10! tabular-nums" :inputmode="signed ? 'text' : 'numeric'" autocomplete="off" placeholder="0" @input="onInput" @blur="text = format(value)">
  </span>
</template>
