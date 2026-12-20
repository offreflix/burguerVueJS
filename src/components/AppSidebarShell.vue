<template>
  <div class="shell">
    <header class="topbar">
      <button
        ref="burger"
        type="button"
        class="burger"
        :aria-expanded="drawerOpen"
        :aria-controls="drawerId"
        aria-label="Abrir menu"
        @click="toggleDrawer"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      <RouterLink to="/" class="topBrand">{{ APP_NAME }}</RouterLink>
      <span class="eyebrow topArea">{{ areaLabel }}</span>
      <UserMenu compact />
    </header>
    <div v-if="drawerOpen" class="backdrop" data-testid="drawer-backdrop" @click="closeDrawer()" />
    <aside
      :id="drawerId"
      ref="drawer"
      class="side"
      :class="{ open: drawerOpen }"
      @keydown="onDrawerKey"
    >
      <button type="button" class="closeDrawer" aria-label="Fechar menu" @click="closeDrawer(true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <RouterLink to="/" class="brand">
        <span class="brandName">{{ APP_NAME }}</span>
        <span class="eyebrow">{{ areaLabel }}</span>
      </RouterLink>
      <nav class="nav" :aria-label="`Menu ${areaLabel}`">
        <RouterLink
          v-for="i in items"
          :key="i.to"
          :to="i.to"
          class="item"
          :class="{ on: isOn(i.to) }"
          :aria-current="isOn(i.to) ? 'page' : undefined"
        >
          {{ i.label }}
        </RouterLink>
      </nav>
      <div class="foot">
        <p v-if="user" class="who">
          <strong>{{ user.name }}</strong>
          <span class="muted">{{ user.email }}</span>
        </p>
        <RouterLink v-if="user" to="/account" class="item">Minha conta</RouterLink>
        <div class="footActions">
          <UiButton variant="ghost" size="sm" @click="toggle">{{
            isDark ? 'Tema claro' : 'Tema escuro'
          }}</UiButton>
          <UiButton v-if="user" variant="secondary" size="sm" @click="logout"
            >Sair da conta</UiButton
          >
        </div>
      </div>
    </aside>
    <main id="conteudo" tabindex="-1" class="content">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import UserMenu from '@/components/UserMenu.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { APP_NAME } from '@/config'
import { useTheme } from '@/composables/useTheme'
import type { User } from '@/domain'
import type { NavItem } from '@/features/types'
import { useAuthAccountStore } from '@/features/auth/stores/authAccount'

const props = defineProps<{
  items: NavItem[]
  user: User | null
  areaLabel: string
  rootPath: string
}>()

const { isDark, toggle } = useTheme()
const account = useAuthAccountStore()
const router = useRouter()
const route = useRoute()

const isOn = (to: string) =>
  to === props.rootPath ? route.path === to : route.path === to || route.path.startsWith(`${to}/`)

const drawerId = useId()
const drawerOpen = ref(false)
const drawer = ref<HTMLElement | null>(null)
const burger = ref<HTMLElement | null>(null)

function toggleDrawer() {
  if (drawerOpen.value) closeDrawer(true)
  else openDrawer()
}
function openDrawer() {
  drawerOpen.value = true
  void nextTick(() => drawer.value?.querySelector<HTMLElement>('.item, button')?.focus())
}
function closeDrawer(restoreFocus = false) {
  drawerOpen.value = false
  if (restoreFocus) void nextTick(() => burger.value?.focus())
}

/** Esc fecha; Tab fica preso dentro do drawer enquanto aberto. */
function onDrawerKey(e: KeyboardEvent) {
  if (!drawerOpen.value) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    return closeDrawer(true)
  }
  if (e.key !== 'Tab') return
  const f = [
    ...(drawer.value?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? []),
  ]
  if (!f.length) return
  const first = f[0]!
  const last = f[f.length - 1]!
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}
function onGlobalKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && drawerOpen.value) closeDrawer(true)
}
document.addEventListener('keydown', onGlobalKey)
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKey))
watch(
  () => route.fullPath,
  () => closeDrawer(),
)

async function logout() {
  drawerOpen.value = false
  await account.signOut()
  await router.push('/login')
}
</script>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 15rem 1fr;
  flex: 1;
  min-height: 100vh;
}
.side {
  position: sticky;
  top: 0;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  height: 100vh;
  padding: 1.25rem 1rem;
  border-right: 1px solid var(--border);
  background: var(--card);
}
.brand {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  color: inherit;
  text-decoration: none;
}
.brandName {
  font-family: var(--font-heading);
  font-weight: 600;
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
  overflow-y: auto;
}
.item {
  padding: 0.5rem 0.75rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted-foreground);
  text-decoration: none;
}
.item:hover {
  background: var(--muted);
  color: var(--foreground);
}
.item.on {
  background: color-mix(in oklch, var(--primary) 12%, transparent);
  color: var(--primary);
}
.who {
  display: flex;
  flex-direction: column;
  font-size: 0.8125rem;
  margin-bottom: 0.5rem;
  overflow-wrap: anywhere;
}
.muted {
  color: var(--muted-foreground);
}
.footActions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.content {
  min-width: 0;
  padding: 2rem 1.5rem 4rem;
}
.topbar,
.backdrop,
.closeDrawer {
  display: none;
}
.footActions :deep(.uiBtn) {
  min-height: 2.75rem;
}
@media (max-width: 760px) {
  .shell {
    grid-template-columns: 1fr;
  }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
    background: var(--card);
  }
  .burger,
  .closeDrawer {
    display: grid;
    place-items: center;
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: transparent;
  }
  .burger svg,
  .closeDrawer svg {
    width: 1.25rem;
    height: 1.25rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .topBrand {
    font-family: var(--font-heading);
    font-weight: 600;
    color: inherit;
    text-decoration: none;
  }
  .topArea {
    margin-right: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 39;
    background: rgb(0 0 0 / 0.5);
  }
  .side {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 40;
    width: min(18rem, 85vw);
    height: 100dvh;
    overflow-y: auto;
    border-right: 1px solid var(--border);
    transform: translateX(-100%);
    visibility: hidden;
    transition:
      transform 0.2s ease-out,
      visibility 0.2s;
  }
  .side.open {
    transform: none;
    visibility: visible;
  }
  .closeDrawer {
    align-self: flex-end;
  }
  .item {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
  }
  .content {
    padding: 1rem 0.875rem 3rem;
    overflow-x: clip;
  }
}
@media (max-width: 760px) and (prefers-reduced-motion: reduce) {
  .side {
    transition: none;
  }
}
</style>
