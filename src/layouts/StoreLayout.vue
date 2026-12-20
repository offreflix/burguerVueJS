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
import { computed, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { APP_NAME } from '@/config'
import { getNav, isTenantScoped, resolveNavTo } from '@/features/registry'
import { useTenantStore } from '@/stores/tenant'

const route = useRoute()
const tenantStore = useTenantStore()
const slug = computed(() => String(route.params.slug ?? ''))
const tenant = computed(() => tenantStore.tenant)
const items = computed(() => getNav('store').filter(isTenantScoped))

// Tema da loja: sobrescreve apenas tokens de cor dentro do layout (sem CSS inline global).
const themeStyle = computed(() => {
  const t = tenant.value?.theme
  if (!t) return undefined
  return { '--primary': t.primary, '--primary-foreground': t.primaryForeground ?? 'white' }
})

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
main {
  flex: 1;
  display: flex;
  flex-direction: column;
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
