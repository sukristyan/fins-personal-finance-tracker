/** Menentukan milik siapa satu gerakan jari: lembar yang ditarik turun, atau browser (gulir, geser, ketuk). */
export function dragIntent(dx: number, dy: number, atTop: boolean): 'wait' | 'drag' | 'ignore' {
  if (Math.hypot(dx, dy) < 4) return 'wait'
  return atTop && dy > Math.abs(dx) ? 'drag' : 'ignore'
}

export interface Sample { y: number; t: number }
/** Kecepatan akhir dalam px/ms; positif berarti turun. Hanya 100 ms terakhir yang dihitung. */
export function velocity(samples: Sample[]): number {
  const last = samples.at(-1)
  const first = last && samples.find((s) => last.t - s.t <= 100)
  return first && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0
}

/** Lembar tertutup bila ditarik cukup jauh atau disentak turun, kecuali jarinya sudah bergerak naik lagi. */
export function shouldClose(distance: number, speed: number, height: number): boolean {
  if (speed < -0.2) return false
  return distance > height * 0.35 || (distance > 24 && speed > 0.4)
}

/** Jarak turun penanda "muat ulang" yang harus dicapai sebelum jari dilepas. */
export const PULL_TRIGGER = 60
/** Penanda bergerak lebih lambat dari jari dan berhenti di batas tertentu. */
export const pullOffset = (distance: number) => Math.min(84, Math.max(0, distance) * 0.55)
