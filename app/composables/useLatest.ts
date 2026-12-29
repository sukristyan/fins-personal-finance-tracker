/** Nilai terakhir yang berisi, agar tampilan tidak berkedip kosong saat data dimuat ulang. */
export const useLatest = <T>(source: Ref<T>) => computed<T>((previous) => source.value ?? previous ?? source.value)
