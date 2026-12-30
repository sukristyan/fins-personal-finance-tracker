import { cropSize, type Crop } from '#shared/avatar'

const SIDE = 512
const TARGET_BYTES = 120 * 1024

export async function readPhoto(file: File): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    if (!image.naturalWidth) throw new Error('kosong')
    return image
  } catch (e) {
    URL.revokeObjectURL(image.src)
    throw e
  }
}

/** Memotong lalu mengompres. Digambar ulang, jadi lokasi dan data kamera di file asli tidak ikut terkirim. */
export async function cutPhoto(photo: HTMLImageElement, crop: Crop): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIDE
  const ctx = canvas.getContext('2d')!
  const size = cropSize({ width: photo.naturalWidth, height: photo.naturalHeight }, crop)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, SIDE, SIDE)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, crop.x - size / 2, crop.y - size / 2, size, size, 0, 0, SIDE, SIDE)
  // JPEG, karena Safari tidak bisa menyimpan WebP dari canvas.
  let blob: Blob | null = null
  for (const quality of [0.85, 0.7, 0.5]) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob && blob.size <= TARGET_BYTES) break
  }
  if (!blob) throw new Error('Foto gagal diproses')
  return blob
}
