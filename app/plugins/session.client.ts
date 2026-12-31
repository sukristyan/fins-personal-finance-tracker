/** Sesi yang berakhir di tengah pemakaian diarahkan ke halaman masuk; yang terkunci menampilkan layar kunci. */
export default defineNuxtPlugin(() => {
  const lock = useLock()
  globalThis.$fetch = $fetch.create({
    onResponseError({ request, response }) {
      if (response.status === 401 && !String(request).includes('/api/auth/')) window.location.assign('/login')
      if (response.status === 423) lock.value = 'locked'
    },
  }) as typeof globalThis.$fetch
})
