export type Theme = 'system' | 'light' | 'dark'
export function useTheme() {
  const theme = useCookie<Theme>('fins_theme', { default: () => 'system', maxAge: 31_536_000, sameSite: 'lax' })
  return { theme }
}
