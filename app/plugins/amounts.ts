// Cookie, supaya nominalnya sudah tersembunyi sejak render server. Satu ref untuk seluruh aplikasi.
export default defineNuxtPlugin(() => ({
  provide: { amountsHidden: useCookie<boolean>('fins_hidden', { default: () => false, maxAge: 31_536_000, sameSite: 'lax' }) },
}))
