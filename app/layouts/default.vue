<script setup lang="ts">
import { ArrowLeftRight, ChartColumn, Gauge, HandCoins, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Repeat, Settings, Tags, Target, TrendingUp, Wallet } from 'lucide-vue-next'

const user = useUser()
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
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]
const bottom = nav.filter((n) => ['/', '/transaksi', '/laporan'].includes(n.to))
watch(() => route.fullPath, () => { menu.value = false })
// Pilihan dompet dan kategori sudah siap saat form transaksi pertama kali dibuka.
onNuxtReady(() => { preloadUrl('/api/wallets'); preloadUrl('/api/categories') })
const leave = () => signOut().catch((e) => toast(errorMessage(e), true))
</script>

<template>
  <div class="lg:grid lg:transition-[grid-template-columns] lg:duration-200 motion-reduce:transition-none" :class="collapsed ? 'lg:grid-cols-[5rem_1fr]' : 'lg:grid-cols-[15rem_1fr]'">
    <aside class="sticky top-0 hidden h-dvh flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-surface p-4 lg:flex">
      <div class="mb-6 flex items-center gap-2" :class="{ 'flex-col': collapsed }">
        <NuxtLink to="/" class="flex min-w-0 flex-1 items-center gap-2 px-2 text-lg font-bold"><img src="/favicon.svg" alt="" class="size-7"><span :class="{ 'sr-only': collapsed }">Fins</span></NuxtLink>
        <button class="btn-icon" :aria-label="collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'" :title="collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'" @click="collapsed = !collapsed">
          <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" class="size-4.5" />
        </button>
      </div>
      <button class="btn btn-primary mb-4 whitespace-nowrap" :class="{ 'px-0!': collapsed }" :title="collapsed ? 'Catat transaksi' : undefined" @click="openTransaction()"><Plus class="size-4 shrink-0" /><span :class="{ 'sr-only': collapsed }">Catat transaksi</span></button>
      <nav aria-label="Menu utama" class="flex flex-col gap-0.5">
        <NuxtLink v-for="n in nav" :key="n.to" :to="n.to" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)" :title="collapsed ? n.label : undefined" class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-muted transition-colors duration-150 hover:bg-sunken hover:text-ink" :class="{ 'justify-center': collapsed }" exact-active-class="bg-brand-soft! text-ink! font-semibold">
          <component :is="n.icon" class="size-4.5 shrink-0" /><span :class="{ 'sr-only': collapsed }">{{ n.label }}</span>
        </NuxtLink>
      </nav>
      <div class="mt-auto flex items-center gap-2 pt-4" :class="collapsed ? 'justify-center' : 'pl-3'">
        <span v-if="!collapsed" class="min-w-0 flex-1 truncate text-sm font-semibold">{{ user?.name }}</span>
        <button class="btn-icon" aria-label="Keluar" title="Keluar" @click="leave"><LogOut class="size-4.5" /></button>
      </div>
      <p class="pt-1 text-muted" :class="collapsed ? 'text-center text-[10px]' : 'pl-3 text-xs'" :title="build">v{{ version }}<template v-if="commit"><br v-if="collapsed"><template v-else> · </template><span class="font-mono">{{ commit }}</span></template></p>
    </aside>

    <main class="mx-auto w-full max-w-5xl min-w-0 px-4 pt-6 pb-28 lg:px-8 lg:pt-8 lg:pb-12 [&>*]:animate-[rise_0.3s_var(--ease-out)]"><slot /></main>

    <nav aria-label="Menu bawah" class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <template v-for="(n, i) in bottom" :key="n.to">
        <button v-if="i === 2" class="flex items-center justify-center" aria-label="Catat transaksi" @click="openTransaction()">
          <span class="flex size-12 items-center justify-center rounded-full bg-brand text-brand-ink transition active:scale-90"><Plus class="size-6" /></span>
        </button>
        <NuxtLink :to="n.to" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)" class="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted transition active:scale-90" exact-active-class="text-brand! font-bold">
          <component :is="n.icon" class="size-5" />{{ n.label }}
        </NuxtLink>
      </template>
      <button class="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted transition active:scale-90" @click="menu = true"><Menu class="size-5" />Lainnya</button>
    </nav>

    <AppModal v-model:open="menu" title="Menu">
      <nav aria-label="Semua menu" class="grid grid-cols-2 gap-2">
        <NuxtLink v-for="n in nav" :key="n.to" :to="n.to" @pointerenter="preloadPage(n.to)" @focus="preloadPage(n.to)" class="btn justify-start!" @click="menu = false"><component :is="n.icon" class="size-4.5" />{{ n.label }}</NuxtLink>
      </nav>
      <button class="btn mt-4 w-full" @click="leave"><LogOut class="size-4" />Keluar</button>
      <p class="mt-3 text-center text-xs text-muted">{{ build }}</p>
    </AppModal>
    <TransactionForm />
    <ConfirmDialog />
    <AppToasts />
  </div>
</template>
