<script setup lang="ts">
import { formatAmount, readTypedAmount } from '#shared/money'

const props = defineProps<{ signed?: boolean }>()
/** Dalam sen. */
const value = defineModel<number | null>({ required: true })
const format = (n: number | null) => (n === null ? '' : formatAmount(n))

function read(s: string, pasted = false) {
  const negative = !!props.signed && s.trim().startsWith('-')
  const typed = readTypedAmount(s, pasted)
  return { value: typed.value && negative ? -typed.value : typed.value, text: (negative ? '-' : '') + typed.text }
}
const text = ref(format(value.value))
watch(value, (v) => { if (v !== read(text.value).value) text.value = format(v) })

// Jumlah yang sudah terisi saat form dibuka ikut disembunyikan sampai kolomnya disentuh.
const hidden = useAmountsHidden()
const covered = ref(!!value.value)
const masked = computed(() => hidden.value && covered.value && !!value.value)

async function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const { inputType, data } = e as InputEvent
  const caret = el.selectionStart ?? el.value.length
  // Titik yang diketik berarti koma desimal; titik ribuan selalu dipasang otomatis.
  const raw = inputType !== 'insertFromPaste' && data?.endsWith('.') && el.value[caret - 1] === '.'
    ? `${el.value.slice(0, caret - 1)},${el.value.slice(caret)}`
    : el.value
  const digitsAfter = raw.slice(caret).replace(/\D/g, '').length
  const next = read(raw, inputType === 'insertFromPaste')
  value.value = next.value
  text.value = next.text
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
    <input :value="masked ? '••••••' : text" class="input pl-10! tabular-nums" :inputmode="signed ? 'text' : 'decimal'" autocomplete="off" placeholder="0" @focus="covered = false" @input="onInput" @blur="text = format(value)">
  </span>
</template>
