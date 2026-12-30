<script setup lang="ts">
import { ImageUp } from 'lucide-vue-next'
import { startCrop, type Crop } from '#shared/avatar'
import type { User } from '#shared/types'

const user = useUser()
const open = useAvatarEditor()
const photo = shallowRef<HTMLImageElement>()
const crop = ref<Crop>({ x: 0, y: 0, zoom: 1 })
const input = ref<HTMLInputElement>()
const { busy, error, run } = useAction()

function drop() {
  if (photo.value) URL.revokeObjectURL(photo.value.src)
  photo.value = undefined
}
watch(open, (now) => { if (now) { drop(); error.value = '' } })
onBeforeUnmount(drop)

async function choose() {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  error.value = ''
  const next = await readPhoto(file).catch(() => undefined)
  if (!next) { error.value = 'Foto ini tidak bisa dibuka. Pakai file JPG, PNG, atau WebP.'; return }
  drop()
  crop.value = startCrop({ width: next.naturalWidth, height: next.naturalHeight })
  photo.value = next
}
async function finish(saving: Promise<User>, message: string) {
  user.value = await saving
  open.value = false
  toast(message)
}
const save = () => run(async () => {
  const image = await cutPhoto(photo.value!, crop.value).catch(() => undefined)
  if (!image) { error.value = 'Foto ini gagal diproses. Coba foto lain.'; return }
  await finish(send<User>('PUT', '/api/auth/avatar', image), 'Foto profil diganti')
})
const remove = () => run(() => finish(send<User>('DELETE', '/api/auth/avatar'), 'Foto profil dihapus'))
</script>

<template>
  <AppModal v-model:open="open" title="Foto profil">
    <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="File foto" class="hidden" @change="choose">
    <form @submit.prevent="save">
      <template v-if="photo">
        <PhotoCropper v-model="crop" :photo="photo" />
        <button type="button" class="btn mx-auto mt-1 mb-4 flex" :disabled="busy" @click="input?.click()"><ImageUp class="size-4" />Pilih foto lain</button>
        <FormActions :busy="busy" :error="error" @cancel="open = false" />
      </template>
      <div v-else-if="user" class="flex flex-col items-center gap-4 pt-2 text-center">
        <UserAvatar :user="user" class="size-32 text-4xl" />
        <p class="text-sm text-muted">Foto dipotong dan diperkecil otomatis sebelum diunggah.</p>
        <p v-if="error" role="alert" class="alert w-full">{{ error }}</p>
        <div class="flex w-full flex-wrap justify-center gap-2">
          <button v-if="user.avatar" type="button" class="btn btn-quiet-danger" :disabled="busy" @click="remove">Hapus foto</button>
          <button type="button" class="btn btn-primary" :disabled="busy" @click="input?.click()"><ImageUp class="size-4" />Pilih foto</button>
        </div>
      </div>
    </form>
  </AppModal>
</template>
