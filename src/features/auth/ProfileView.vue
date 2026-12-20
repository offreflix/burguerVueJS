<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Conta</span>
      <h1>Meu perfil</h1>
    </header>
    <div v-if="user" class="card box">
      <dl>
        <dt>Nome</dt>
        <dd>{{ user.name }}</dd>
        <dt>E-mail</dt>
        <dd>{{ user.email }}</dd>
        <dt v-if="user.phone">Telefone</dt>
        <dd v-if="user.phone">{{ formatPhone(user.phone) }}</dd>
        <dt>Papel</dt>
        <dd>
          <UiBadge tone="primary">{{ ROLE_LABELS[user.role] }}</UiBadge>
        </dd>
        <dt v-if="tenant">Loja</dt>
        <dd v-if="tenant">{{ tenant.name }} (/{{ tenant.slug }})</dd>
        <dt>Membro desde</dt>
        <dd>{{ formatDate(user.createdAt) }}</dd>
        <dt v-if="expiresAt">Sessão válida até</dt>
        <dd v-if="expiresAt">{{ formatDateTime(expiresAt) }}</dd>
      </dl>
      <div class="actions">
        <UiButton v-if="homePath !== '/'" :to="homePath" variant="secondary">Ir ao painel</UiButton>
        <UiButton variant="destructive" :loading="leaving" @click="logout">Sair da conta</UiButton>
      </div>
    </div>
    <UiEmptyState v-else title="Você não está logado" description="Entre para ver seu perfil.">
      <UiButton to="/login">Entrar</UiButton>
    </UiEmptyState>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import type { Tenant } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { formatDate, formatDateTime } from '@/utils/format'
import { formatPhone } from '@/utils/validation'
import { ROLE_LABELS, homeForRole } from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const router = useRouter()
const sessionStore = useSessionStore()
const account = useAuthAccountStore()
const leaving = ref(false)
const tenant = ref<Tenant | null>(null)
const user = computed(() => sessionStore.user)
const expiresAt = computed(() => sessionStore.session?.expiresAt)
const homePath = computed(() => (user.value ? homeForRole(user.value.role) : '/'))

onMounted(async () => {
  account.startExpiryWatch()
  const id = user.value?.tenantId
  if (id) tenant.value = await services.tenants.getById(id).catch(() => null)
})

async function logout() {
  leaving.value = true
  try {
    await account.signOut()
    await router.push('/login')
  } finally {
    leaving.value = false
  }
}
</script>

<style scoped>
.box {
  max-width: 32rem;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.5rem 1.25rem;
}
dt {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
dd {
  margin: 0;
}
.actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
</style>
