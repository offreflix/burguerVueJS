<template>
  <div v-if="user" ref="root" class="userMenu">
    <button
      type="button"
      class="trigger"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      :aria-label="`Menu da conta de ${user.name}`"
      @click="open = !open"
    >
      <span class="avatar" aria-hidden="true">{{ initial }}</span>
      <span v-if="!compact" class="triggerName">{{ user.name }}</span>
    </button>
    <div
      v-if="open"
      :id="menuId"
      class="menu"
      role="menu"
      aria-label="Conta"
      @keydown.esc="close(true)"
    >
      <p class="who">
        <strong>{{ user.name }}</strong>
        <span class="muted">{{ user.email }}</span>
        <span class="role">{{ ROLE_LABELS[user.role] }}</span>
      </p>
      <RouterLink to="/account" class="mi" role="menuitem" @click="close()">Minha conta</RouterLink>
      <RouterLink v-if="switchTo" :to="switchTo" class="mi" role="menuitem" @click="close()">
        Trocar de loja
      </RouterLink>
      <button type="button" class="mi danger" role="menuitem" :disabled="leaving" @click="logout">
        Sair da conta
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ROLE_LABELS } from '@/features/auth/lib'
import { useAuthAccountStore } from '@/features/auth/stores/authAccount'
import { useStorefrontCartStore } from '@/features/storefront/stores/cart'
import { useSessionStore } from '@/stores/session'

withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

const session = useSessionStore()
const account = useAuthAccountStore()
const cart = useStorefrontCartStore()
const router = useRouter()
const menuId = useId()
const open = ref(false)
const leaving = ref(false)
const root = ref<HTMLElement | null>(null)

const user = computed(() => session.user)
const initial = computed(() => (user.value?.name ?? '?').trim().charAt(0).toUpperCase())
/** Superadmin troca de loja na plataforma; cliente escolhe outra loja na página inicial. */
const switchTo = computed(() => {
  if (user.value?.role === 'superadmin') return '/platform'
  if (user.value?.role === 'customer') return '/'
  return null
})

function close(focus = false) {
  open.value = false
  if (focus) root.value?.querySelector<HTMLElement>('.trigger')?.focus()
}

function onDocClick(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) close(true)
}

async function logout() {
  leaving.value = true
  try {
    cart.clear()
    await account.signOut()
    open.value = false
    await router.push('/login')
  } finally {
    leaving.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.userMenu {
  position: relative;
}
.trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0 0.5rem 0 0.25rem;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: transparent;
  max-width: 11rem;
}
.trigger:hover {
  background: var(--muted);
}
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 9999px;
  background: var(--primary);
  color: var(--primary-foreground);
  font-weight: 600;
}
.triggerName {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
}
.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 0.5rem);
  z-index: 60;
  display: flex;
  flex-direction: column;
  width: min(16rem, calc(100vw - 1.5rem));
  padding: 0.5rem;
  border-radius: 0.875rem;
  background: var(--card);
  box-shadow:
    0 0 0 1px var(--border),
    0 12px 32px rgb(0 0 0 / 0.25);
}
.who {
  display: flex;
  flex-direction: column;
  padding: 0.5rem 0.75rem 0.75rem;
  margin-bottom: 0.25rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}
.muted {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}
.role {
  align-self: flex-start;
  margin-top: 0.375rem;
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
  background: color-mix(in oklch, var(--primary) 12%, transparent);
  color: var(--primary);
  font-size: 0.75rem;
}
.mi {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.625rem;
  background: transparent;
  color: inherit;
  font-size: 0.9375rem;
  text-align: left;
  text-decoration: none;
}
.mi:hover {
  background: var(--muted);
}
.danger {
  color: var(--destructive);
}
</style>
