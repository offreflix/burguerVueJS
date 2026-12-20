<template>
  <div class="shell">
    <aside class="side">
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
        <div class="footActions">
          <UiButton variant="ghost" size="sm" @click="toggle">{{
            isDark ? 'Tema claro' : 'Tema escuro'
          }}</UiButton>
          <UiButton v-if="user" variant="secondary" size="sm" @click="logout">Sair</UiButton>
        </div>
      </div>
    </aside>
    <main id="conteudo" tabindex="-1" class="content">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import { APP_NAME } from '@/config'
import { useTheme } from '@/composables/useTheme'
import type { User } from '@/domain'
import type { NavItem } from '@/features/types'
import { useSessionStore } from '@/stores/session'

const props = defineProps<{
  items: NavItem[]
  user: User | null
  areaLabel: string
  rootPath: string
}>()

const { isDark, toggle } = useTheme()
const session = useSessionStore()
const router = useRouter()
const route = useRoute()

const isOn = (to: string) =>
  to === props.rootPath ? route.path === to : route.path === to || route.path.startsWith(`${to}/`)

async function logout() {
  await session.signOut()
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
@media (max-width: 760px) {
  .shell {
    grid-template-columns: 1fr;
  }
  .side {
    position: static;
    height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
  .nav {
    flex-direction: row;
    flex-wrap: wrap;
    flex: none;
  }
}
</style>
