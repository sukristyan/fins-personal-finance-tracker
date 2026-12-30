<script setup lang="ts" generic="T extends string | boolean">
const props = defineProps<{ options: readonly (readonly [T, string])[]; label: string }>()
const value = defineModel<T>({ required: true })
const index = computed(() => props.options.findIndex(([v]) => v === value.value))
</script>

<template>
  <div class="seg" role="group" :aria-label="label" :style="{ '--n': options.length, '--i': index }">
    <button v-for="[v, text] in options" :key="String(v)" type="button" :aria-pressed="value === v" @click="value = v">{{ text }}</button>
  </div>
</template>
