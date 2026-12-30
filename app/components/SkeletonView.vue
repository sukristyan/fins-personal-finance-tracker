<script setup lang="ts">
export type SkeletonKind = 'cards' | 'list' | 'groups' | 'dashboard' | 'report'
withDefaults(defineProps<{ kind?: SkeletonKind }>(), { kind: 'cards' })
const bars = [45, 70, 55, 85, 60, 75]
</script>

<template>
  <div class="skeleton" role="status" aria-label="Memuat data">
    <ul v-if="kind === 'list'" class="card divide-y divide-line">
      <li v-for="n in 6" :key="n" class="flex items-center gap-3 px-4 py-3.5">
        <span class="sk size-3 rounded-full" />
        <span class="flex flex-1 flex-col gap-2"><span class="sk h-3.5" :style="{ width: `${25 + ((n * 17) % 30)}%` }" /><span class="sk h-3 w-1/5" /></span>
        <span class="sk h-3.5 w-20" />
      </li>
    </ul>
    <div v-else-if="kind === 'groups'" class="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
      <div v-for="g in 2" :key="g" class="card flex flex-col gap-6 p-4"><span class="sk h-4 w-28" /><span v-for="n in 5" :key="n" class="flex items-center gap-3"><span class="sk size-3 rounded-full" /><span class="sk h-3.5" :style="{ width: `${30 + ((n * 13) % 30)}%` }" /></span></div>
    </div>
    <ul v-else-if="kind === 'cards'" class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <li v-for="n in 4" :key="n" class="card flex flex-col gap-3 p-4"><span class="sk h-4 w-1/3" /><span class="sk h-6 w-1/2" /><span class="sk h-3 w-2/3" /><span class="sk mt-1 h-2 w-full" /></li>
    </ul>
    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="card flex flex-col gap-5 p-5 md:col-span-2">
        <template v-if="kind === 'dashboard'"><span class="sk h-3.5 w-24" /><span class="sk h-9 w-64 max-w-full" /></template>
        <span class="grid grid-cols-1 gap-4 sm:grid-cols-3"><span v-for="n in 3" :key="n" class="flex flex-col gap-2"><span class="sk h-3 w-20" /><span class="sk h-5 w-32" /></span></span>
      </div>
      <div class="card flex h-64 items-end gap-3 p-5"><span v-for="h in bars" :key="h" class="sk flex-1" :style="{ height: `${h}%` }" /></div>
      <div class="card flex h-64 flex-col justify-between p-5"><span v-for="h in bars.slice(1)" :key="h" class="flex flex-col gap-2"><span class="sk h-3 w-24" /><span class="sk h-2" :style="{ width: `${h}%` }" /></span></div>
    </div>
  </div>
</template>
