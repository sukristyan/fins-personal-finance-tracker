/** Sesi yang berakhir di tengah pemakaian diarahkan ke halaman masuk. */
export default defineNuxtPlugin(() => {
  globalThis.$fetch = $fetch.create({
    onResponseError({ request, response }) {
      if (response.status === 401 && !String(request).includes('/api/auth/')) window.location.assign('/login')
    },
  }) as typeof globalThis.$fetch
})
