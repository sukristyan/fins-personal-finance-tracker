// Cookie, bukan localStorage, supaya lebar sidebar sudah benar sejak render server.
export function useSidebar() {
  const collapsed = useCookie<boolean>('fins_sidebar', { default: () => false, maxAge: 31_536_000, sameSite: 'lax' })
  return { collapsed }
}
