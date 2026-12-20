<template>
  <header class="nav">
    <div class="navInner">
      <router-link to="/" class="brand">
        <picture>
          <source :srcset="LOGO_WEBP" type="image/webp" />
          <img
            :src="LOGO_PNG"
            :alt="alt"
            class="logo"
            width="32"
            height="32"
            fetchpriority="high"
            decoding="async"
          />
        </picture>
        <span class="brandName">{{ APP_NAME }}</span>
      </router-link>
      <nav class="links" aria-label="Principal">
        <router-link v-for="item in items" :key="item.to" :to="item.to" class="link">
          {{ item.label }}
        </router-link>
      </nav>
      <button
        type="button"
        class="themeBtn"
        :aria-label="isDark ? 'Ativar tema claro' : 'Ativar tema escuro'"
        @click="toggle"
      >
        <svg v-if="isDark" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
          />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </button>
      <UserMenu compact />
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { getNav, isTenantScoped } from '@/features/registry'
import UserMenu from '@/components/UserMenu.vue'
import { useSessionStore } from '@/stores/session'
import { APP_NAME, LOGO_PNG, LOGO_WEBP } from '@/config'

defineProps<{ alt: string }>()
const { isDark, toggle } = useTheme()
const session = useSessionStore()
// Itens globais da área "store" (os que dependem de :slug aparecem no StoreLayout).
const items = computed(() => getNav('store', session.role).filter((i) => !isTenantScoped(i)))
</script>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid color-mix(in oklch, var(--border) 60%, transparent);
  background: color-mix(in oklch, var(--background) 80%, transparent);
  backdrop-filter: blur(12px);
}

.navInner {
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
  width: 32px;
  height: 32px;
}

.brandName {
  font-family: var(--font-heading);
  font-weight: 600;
  letter-spacing: -0.02em;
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
  transition:
    color 0.2s ease-out,
    background-color 0.2s ease-out;
}

.link:hover {
  color: var(--foreground);
  background: var(--muted);
}

.link.router-link-exact-active {
  color: var(--primary);
  background: color-mix(in oklch, var(--primary) 12%, transparent);
}

.themeBtn {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: transparent;
  color: var(--muted-foreground);
  transition:
    color 0.2s ease-out,
    background-color 0.2s ease-out;
}

.themeBtn:hover {
  color: var(--foreground);
  background: var(--muted);
}

.themeBtn svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (max-width: 640px) {
  .navInner {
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
  .themeBtn {
    width: 2.75rem;
    height: 2.75rem;
  }
}
@media (max-width: 480px) {
  .brandName {
    display: none;
  }
}
</style>
