<script setup lang="ts">
import { ArrowLeftRight, Bell, ChartColumn, Gauge, HandCoins, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Plus, Repeat, Settings, Tags, Target, TrendingUp, Wallet } from 'lucide-vue-next'

const route = useRoute()
const menu = ref(false)
const { collapsed } = useSidebar()
const { version, commit } = useRuntimeConfig().public
const build = commit ? `Versi ${version}, commit ${commit}` : `Versi ${version}`
const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transaksi', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/dompet', label: 'Dompet', icon: Wallet },
  { to: '/budget', label: 'Budget', icon: Gauge },
  { to: '/target', label: 'Target', icon: Target },
  { to: '/investasi', label: 'Investasi', icon: TrendingUp },
  { to: '/utang', label: 'Utang & piutang', icon: HandCoins },
  { to: '/berulang', label: 'Berulang', icon: Repeat },
  { to: '/laporan', label: 'Laporan', icon: ChartColumn },
  { to: '/kategori', label: 'Kategori', icon: Tags },
  { to: '/notifikasi', label: 'Notifikasi', icon: Bell },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]
// Di HP tiap halaman hanya punya satu tempat: bilah bawah, lembar "Lainnya", atau menu akun (Pengaturan).
const tabs = ['/', '/transaksi', '/laporan']
const bottom = nav.filter((n) => tabs.includes(n.to))
const rest = nav.filter((n) => !tabs.includes(n.to) && n.to !== '/pengaturan')
const inRest = computed(() => rest.some((n) => n.to === route.path))
watch(() => route.fullPath, () => { menu.value = false })
// Pilihan dompet dan kategori sudah siap saat form transaksi pertama kali dibuka.
onNuxtReady(() => { preloadUrl('/api/wallets'); preloadUrl('/api/categories') })
</script>

<template>
  <div class="md:grid md:grid-cols-[calc(5rem+var(--left))_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-200 motion-reduce:transition-none" :class="{ 'lg:grid-cols-[calc(15rem+var(--left))_minmax(0,1fr)]': !collapsed }" :data-rail="collapsed || undefined">
    <aside class="sticky top-0 hidden h-dvh flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-surface p-4 pt-(--top) pl-[calc(1rem+var(--left))] md:flex rail:pr-1.5 rail:pl-[calc(0.375rem+var(--left))]">
      <NuxtLink to="/" class="mb-4 flex h-16 shrink-0 items-center gap-2 px-2 text-lg font-bold rail:justify-center"><img src="/favicon.svg" alt="" class="size-7"><span class="rail:sr-only">Fins</span></NuxtLink>
      <button class="btn btn-primary mb-4 shrink-0 rail:mx-1 rail:min-h-13 rail:flex-col rail:gap-0.5 rail:px-0 rail:text-[11px]" title="Catat transaksi" @click="openTransaction()"><Plus class="size-4 shrink-0" /><span>Catat<span class="rail:sr-only"> transaksi</span></span></button>
      <nav aria-label="Menu utama" class="flex flex-col gap-0.5">
        <NuxtLink v-for="n in nav" :key="n.to" :to="n.to" :title="n.label" class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-muted transition-colors duration-150 hover:bg-sunken hover:text-ink rail:min-h-12 rail:flex-col rail:justify-center rail:gap-1 rail:px-0.5 rail:py-1.5 rail:text-center rail:text-[10px] rail:leading-tight rail:whitespace-normal" exact-active-class="bg-brand-soft! text-ink! font-semibold" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)">
          <component :is="n.icon" class="size-4.5 shrink-0" /><span>{{ n.label }}</span>
        </NuxtLink>
      </nav>
      <p class="mt-auto pt-4 pl-3 text-xs text-muted rail:pl-0 rail:text-center rail:text-[10px]" :title="build">v{{ version }}<template v-if="commit"><span class="rail:hidden"> · </span><span class="font-mono rail:block">{{ commit }}</span></template></p>
    </aside>

    <PullRefresh class="min-w-0">
      <header class="sticky top-0 z-30 touch-none flex h-[calc(4rem+var(--top))] items-center justify-between border-b border-line bg-surface pt-(--top) pr-[max(1rem,var(--right))] pl-[max(1rem,var(--left))] md:pl-4 lg:px-8">
        <NuxtLink to="/" class="flex items-center gap-2 text-lg font-bold md:hidden"><img src="/favicon.svg" alt="" class="size-7">Fins</NuxtLink>
        <button class="btn-icon -ml-3 max-lg:hidden" :aria-label="collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'" :title="collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'" @click="collapsed = !collapsed">
          <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" class="size-4.5" />
        </button>
        <div class="ml-auto flex items-center gap-1"><ThemeToggle /><UserMenu /></div>
      </header>
      <main class="mx-auto w-full max-w-5xl min-w-0 pt-6 pr-[max(1rem,var(--right))] pb-[calc(6rem+var(--bottom))] pl-[max(1rem,var(--left))] md:pb-12 md:pl-4 lg:px-8 lg:pt-8 [&>*]:animate-[rise_0.3s_var(--ease-out)]"><slot /><AppFooter class="mt-10" /></main>
    </PullRefresh>

    <nav aria-label="Menu bawah" class="fixed inset-x-0 bottom-0 z-40 touch-none grid grid-cols-5 border-t border-line bg-surface pr-(--right) pb-(--bottom) pl-(--left) md:hidden">
      <template v-for="(n, i) in bottom" :key="n.to">
        <button v-if="i === 2" class="tab font-bold text-ink!" @click="openTransaction()">
          <span class="-my-1 flex h-8 w-12 items-center justify-center rounded-full bg-brand text-brand-ink"><Plus class="size-5" /></span>Catat
        </button>
        <NuxtLink :to="n.to" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)" class="tab" exact-active-class="text-brand! font-bold">
          <component :is="n.icon" class="size-5" />{{ n.label }}
        </NuxtLink>
      </template>
      <button class="tab" :class="{ 'text-brand! font-bold': inRest }" :aria-current="inRest || undefined" aria-haspopup="dialog" @click="menu = true"><Menu class="size-5" />Lainnya</button>
    </nav>

    <AppModal v-model:open="menu" title="Menu lainnya">
      <nav aria-label="Menu lainnya" class="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2">
        <NuxtLink v-for="n in rest" :key="n.to" :to="n.to" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)" class="btn justify-start! px-3!" exact-active-class="border-transparent! bg-brand-soft!" @click="menu = false"><component :is="n.icon" class="size-4.5" />{{ n.label }}</NuxtLink>
      </nav>
      <p class="mt-3 text-center text-xs text-muted">{{ build }}</p>
    </AppModal>
    <TransactionForm />
    <AvatarEditor />
    <InstallHelp />
    <ConfirmDialog />
    <AppToasts />
  </div>
</template>
