<template>
  <div class="store" :style="themeStyle">
    <header class="storeHead">
      <div class="inner">
        <RouterLink :to="`/${slug}`" class="brand">
          <img
            v-if="tenant?.logo"
            :src="tenant.logo"
            :alt="`Logo ${tenant.name}`"
            class="logo"
            width="36"
            height="36"
          />
          <span class="name">{{ tenant?.name ?? slug }}</span>
        </RouterLink>
        <nav v-if="items.length" class="links" aria-label="Loja">
          <RouterLink
            v-for="i in items"
            :key="i.to + i.label"
            :to="resolveNavTo(i, slug)"
            class="link"
          >
            {{ i.label }}
          </RouterLink>
        </nav>
        <div class="acct">
          <button
            type="button"
            class="avatar"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            :aria-label="
              session.isAuthenticated ? `Menu da conta de ${session.user?.name}` : 'Menu'
            "
            @click="menuOpen = !menuOpen"
          >
            {{ session.isAuthenticated ? initial : '☰' }}
          </button>
          <div v-if="menuOpen" class="menu" role="menu" @click="menuOpen = false">
            <p v-if="session.isAuthenticated" class="who">{{ session.user?.name }}</p>
            <RouterLink
              v-for="i in items"
              :key="`m-${i.to}${i.label}`"
              :to="resolveNavTo(i, slug)"
              class="mi mobileOnly"
              role="menuitem"
            >
              {{ i.label }}
            </RouterLink>
            <button
              v-if="session.isAuthenticated"
              type="button"
              class="mi out"
              role="menuitem"
              @click="logout"
            >
              Sair
            </button>
            <RouterLink v-else :to="loginTo" class="mi" role="menuitem">Entrar</RouterLink>
          </div>
        </div>
      </div>
    </header>
    <main id="conteudo" tabindex="-1">
      <slot />
    </main>
    <footer class="storeFoot">
      <span>{{ tenant?.name }}</span>
      <span class="muted">Powered by {{ APP_NAME }}</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { APP_NAME } from '@/config'
import { getNav, isTenantScoped, resolveNavTo } from '@/features/registry'
import { useSessionStore } from '@/stores/session'
import { useTenantStore } from '@/stores/tenant'

const route = useRoute()
const router = useRouter()
const tenantStore = useTenantStore()
const session = useSessionStore()
const menuOpen = ref(false)
const initial = computed(() => (session.user?.name ?? '?').trim().charAt(0).toUpperCase() || '?')
const loginTo = computed(() => ({ path: '/login', query: { redirect: `/${slug.value}` } }))

async function logout() {
  menuOpen.value = false
  await session.signOut()
  await router.push(`/${slug.value}`)
}
const slug = computed(() => String(route.params.slug ?? ''))
const tenant = computed(() => tenantStore.tenant)
const items = computed(() => getNav('store').filter(isTenantScoped))

// Tema da loja: sobrescreve apenas tokens de cor dentro do layout (sem CSS inline global).
const themeStyle = computed(() => {
  const t = tenant.value?.theme
  if (!t) return undefined
  return { '--primary': t.primary, '--primary-foreground': t.primaryForeground ?? 'white' }
})

watch(
  () => route.fullPath,
  () => (menuOpen.value = false),
)
watch(slug, (s) => s && void tenantStore.loadBySlug(s), { immediate: true })
</script>

<style scoped>
.store {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 100vh;
}
.storeHead {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid var(--border);
  background: color-mix(in oklch, var(--background) 85%, transparent);
  backdrop-filter: blur(12px);
}
.inner {
  display: flex;
  align-items: center;
  gap: 1rem;
  max-width: 72rem;
  margin: 0 auto;
  padding: 0.75rem 1.5rem;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-right: auto;
  color: inherit;
  text-decoration: none;
}
.logo {
  border-radius: 0.5rem;
  object-fit: cover;
}
.name {
  font-family: var(--font-heading);
  font-weight: 600;
}
.links {
  display: flex;
  gap: 0.25rem;
}
.link {
  padding: 0.375rem 0.875rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted-foreground);
  text-decoration: none;
}
.link:hover {
  background: var(--muted);
  color: var(--foreground);
}
.link.router-link-active {
  color: var(--primary);
  background: color-mix(in oklch, var(--primary) 12%, transparent);
}
.acct {
  position: relative;
}
.login,
.avatar {
  display: inline-grid;
  place-items: center;
  min-height: 2.5rem;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: transparent;
  color: var(--foreground);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
}
.login {
  padding: 0 1rem;
}
.avatar {
  width: 2.5rem;
  background: var(--primary);
  color: var(--primary-foreground);
  border-color: transparent;
}
.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 0.5rem);
  z-index: 40;
  display: grid;
  min-width: 13rem;
  padding: 0.375rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.2);
}
.who {
  padding: 0.5rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--muted-foreground);
  overflow: hidden;
  text-overflow: ellipsis;
}
.mi {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: var(--foreground);
  font: inherit;
  text-align: left;
  text-decoration: none;
}
.mi:hover {
  background: var(--muted);
}
.out {
  color: var(--destructive);
}
.mobileOnly {
  display: none;
}
@media (max-width: 40rem) {
  .inner {
    gap: 0.5rem;
    padding: 0.5rem 1rem;
  }
  .links {
    display: none;
  }
  .mobileOnly {
    display: flex;
  }
  .name {
    max-width: 11rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
@media (max-width: 640px) {
  .inner {
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 0.5rem 0.875rem;
  }
  .links {
    order: 3;
    flex: 1 0 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .link {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    white-space: nowrap;
  }
  .storeFoot {
    padding: 1rem 0.875rem;
  }
}
.storeFoot {
  display: flex;
  justify-content: space-between;
  max-width: 72rem;
  width: 100%;
  margin: 0 auto;
  padding: 1.5rem;
  font-size: 0.8125rem;
}
.muted {
  color: var(--muted-foreground);
}
</style>
