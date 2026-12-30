/** Batas di server. Hasil potongan dari aplikasi jauh di bawah ini. */
export const MAX_AVATAR_BYTES = 512 * 1024
export const MAX_ZOOM = 4

export interface Size { width: number; height: number }
/** Potongan persegi: titik tengahnya dalam piksel foto asli; zoom 1 = persegi terbesar yang muat. */
export interface Crop { x: number; y: number; zoom: number }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const cropSize = (photo: Size, { zoom }: Crop) => Math.min(photo.width, photo.height) / zoom

function inside(photo: Size, crop: Crop): Crop {
  const half = cropSize(photo, crop) / 2
  return { x: clamp(crop.x, half, photo.width - half), y: clamp(crop.y, half, photo.height - half), zoom: crop.zoom }
}

export const startCrop = (photo: Size): Crop => ({ x: photo.width / 2, y: photo.height / 2, zoom: 1 })

/** `dx` dan `dy`: jarak geser foto sebagai bagian dari lebar bingkai. */
export function pan(photo: Size, crop: Crop, dx: number, dy: number): Crop {
  const size = cropSize(photo, crop)
  return inside(photo, { ...crop, x: crop.x - dx * size, y: crop.y - dy * size })
}

/** `atX` dan `atY`: titik yang tetap di tempat, dihitung dari tengah bingkai sebagai bagian dari lebarnya. */
export function zoomTo(photo: Size, crop: Crop, zoom: number, atX = 0, atY = 0): Crop {
  const next = { ...crop, zoom: clamp(zoom, 1, MAX_ZOOM) }
  const shrink = cropSize(photo, crop) - cropSize(photo, next)
  return inside(photo, { ...next, x: crop.x + atX * shrink, y: crop.y + atY * shrink })
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = (word?: string) => Array.from(word ?? '')[0] ?? ''
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : '')).toUpperCase() || '?'
}
