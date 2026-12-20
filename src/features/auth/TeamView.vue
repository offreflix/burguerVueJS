<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Administração</span>
      <h1>Equipe</h1>
      <p>Quem tem acesso ao painel da loja.</p>
    </header>

    <TenantPicker @change="load" />

    <UiEmptyState
      v-if="account.needsTenantPick"
      title="Selecione uma loja"
      description="Escolha acima a loja que deseja gerenciar."
    />
    <template v-else>
      <p v-if="error" class="formError" role="alert">{{ error }}</p>
      <p v-if="loading" role="status"><UiSpinner label="Carregando equipe" /></p>
      <div v-else class="card tableWrap">
        <table>
          <caption class="sr">
            Membros da equipe
          </caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">E-mail</th>
              <th scope="col">Papel</th>
              <th scope="col"><span class="sr">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in members" :key="m.id">
              <td>
                {{ m.name }}
                <UiBadge v-if="m.id === session.user?.id" tone="primary">Você</UiBadge>
              </td>
              <td>{{ m.email }}</td>
              <td>
                <UiBadge :tone="m.role === 'owner' ? 'success' : 'neutral'">{{
                  ROLE_LABELS[m.role]
                }}</UiBadge>
              </td>
              <td class="right">
                <UiButton
                  v-if="canManage && m.role === 'staff'"
                  variant="destructive"
                  size="sm"
                  :aria-label="`Remover ${m.name}`"
                  @click="toRemove = m"
                >
                  Remover
                </UiButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <form v-if="canManage" class="card invite" novalidate @submit.prevent="invite">
        <h2>Convidar atendente</h2>
        <UiField label="Nome" :error="errors.name" required>
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              v-model="name"
              class="control"
              autocomplete="off"
              :aria-describedby="describedBy"
            />
          </template>
        </UiField>
        <UiField label="E-mail" :error="errors.email" required>
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              v-model="email"
              class="control"
              type="email"
              autocomplete="off"
              :aria-describedby="describedBy"
            />
          </template>
        </UiField>
        <p v-if="inviteError" class="formError" role="alert">{{ inviteError }}</p>
        <p v-if="invited" class="ok" role="status">
          Convite criado para {{ invited.email }}. Senha temporária (demo): <code>trocar123</code>.
          O backend real enviará o convite por e-mail.
        </p>
        <UiButton type="submit" :loading="inviting">Convidar</UiButton>
      </form>
    </template>

    <UiModal
      :model-value="!!toRemove"
      title="Remover atendente"
      @update:model-value="toRemove = null"
    >
      <p>
        Remover <strong>{{ toRemove?.name }}</strong> da equipe? A pessoa perde o acesso ao painel.
      </p>
      <template #footer>
        <UiButton variant="secondary" @click="toRemove = null">Cancelar</UiButton>
        <UiButton variant="destructive" :loading="removing" @click="confirmRemove"
          >Remover</UiButton
        >
      </template>
    </UiModal>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiField from '@/components/ui/UiField.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiSpinner from '@/components/ui/UiSpinner.vue'
import type { User } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import TenantPicker from './components/TenantPicker.vue'
import { ROLE_LABELS, validateEmail } from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const account = useAuthAccountStore()
const session = useSessionStore()
const members = ref<User[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const name = ref('')
const email = ref('')
const errors = reactive<{ name?: string; email?: string }>({})
const inviting = ref(false)
const inviteError = ref<string | null>(null)
const invited = ref<User | null>(null)
const toRemove = ref<User | null>(null)
const removing = ref(false)

const canManage = computed(() => account.can('owner', 'superadmin'))

async function load() {
  const tenantId = account.tenantId
  if (!tenantId) {
    members.value = []
    return
  }
  loading.value = true
  error.value = null
  try {
    members.value = await services.auth.listStaff(tenantId)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function invite() {
  const tenantId = account.tenantId
  inviteError.value = null
  invited.value = null
  errors.name = name.value.trim() ? undefined : 'Informe o nome.'
  errors.email = validateEmail(email.value)
  if (errors.name || errors.email || !tenantId) return
  inviting.value = true
  try {
    invited.value = await services.auth.inviteStaff(tenantId, {
      name: name.value.trim(),
      email: email.value.trim(),
    })
    name.value = ''
    email.value = ''
    await load()
  } catch (e) {
    inviteError.value = errorMessage(e)
  } finally {
    inviting.value = false
  }
}

async function confirmRemove() {
  const target = toRemove.value
  const tenantId = account.tenantId
  if (!target || !tenantId) return
  removing.value = true
  try {
    await services.auth.removeStaff(tenantId, target.id)
    toRemove.value = null
    await load()
  } catch (e) {
    error.value = errorMessage(e)
    toRemove.value = null
  } finally {
    removing.value = false
  }
}

onMounted(() => {
  account.startExpiryWatch()
  void load()
})
</script>

<style scoped>
.tableWrap {
  overflow-x: auto;
  margin-bottom: 1.5rem;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  text-align: left;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border);
}
.right {
  text-align: right;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.invite {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 28rem;
  padding: 1.5rem;
  align-items: flex-start;
}
.invite :deep(.field) {
  align-self: stretch;
}
.formError {
  color: var(--destructive);
  font-size: 0.875rem;
}
.ok {
  color: var(--success);
  font-size: 0.875rem;
}
</style>
