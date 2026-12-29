export default defineNuxtRouteMiddleware(async (to) => {
  const user = await loadUser()
  const guest = to.path === '/login' || to.path === '/register'
  if (!user && !guest) return navigateTo('/login')
  if (user && guest) return navigateTo('/')
})
