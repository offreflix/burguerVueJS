<template>
  <section class="center">
    <h1>Central de privacidade</h1>
    <p class="muted">Gerencie seus consentimentos e exerça seus direitos previstos na LGPD.</p>

    <div class="card">
      <h2>Preferências de cookies</h2>
      <label><input type="checkbox" checked disabled /> Essenciais (sempre ativos)</label>
      <label><input v-model="analytics" type="checkbox" /> Estatísticas de uso</label>
      <label><input v-model="marketing" type="checkbox" /> Marketing</label>
      <UiButton @click="savePrefs">Salvar preferências</UiButton>
    </div>

    <div class="card">
      <h2>Meus dados</h2>
      <p v-if="!userId" class="muted">
        Entre na sua conta para exportar ou excluir seus dados.
        <RouterLink to="/login?redirect=/privacidade/meus-dados">Entrar</RouterLink>
      </p>
      <div class="row">
        <UiButton :disabled="!userId" @click="doExport">Exportar meus dados (JSON)</UiButton>
        <UiButton variant="destructive" :disabled="!userId" @click="confirming = true"
          >Excluir meus dados</UiButton
        >
      </div>
    </div>

    <p v-if="msg" role="status" class="msg">{{ msg }}</p>

    <ConfirmDialog
      :open="confirming"
      title="Excluir meus dados?"
      message="Esta ação remove seu perfil e consentimentos e anonimiza seus pedidos. Não pode ser desfeita."
      confirm-label="Excluir"
      @confirm="doDelete"
      @cancel="confirming = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { UiButton } from '@/components/ui'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { useHead } from '../composables/useHead'
import { useLaunchConsentStore } from '../stores/consent'

useHead({ title: 'Central de privacidade', noindex: true })

const session = useSessionStore()
const consent = useLaunchConsentStore()
const userId = computed(() => session.user?.id)
const analytics = ref(false)
const marketing = ref(false)
const msg = ref('')
const confirming = ref(false)

onMounted(async () => {
  await consent.load()
  analytics.value = consent.granted('analytics')
  marketing.value = consent.granted('marketing')
})

async function savePrefs() {
  await consent.save({ analytics: analytics.value, marketing: marketing.value })
  msg.value = 'Preferências salvas.'
}

async function doExport() {
  if (!userId.value) return
  const data = await services.consent.exportUserData(userId.value)
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'meus-dados.json'
  a.click()
  URL.revokeObjectURL(url)
  msg.value = 'Exportação gerada.'
}

async function doDelete() {
  confirming.value = false
  if (!userId.value) return
  await services.consent.deleteUserData(userId.value)
  await session.signOut()
  msg.value = 'Seus dados foram excluídos.'
}
</script>

<style scoped>
.center {
  max-width: 42rem;
  margin: 2rem auto;
  padding: 0 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
  padding: 1.25rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.row {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.muted {
  color: var(--muted-foreground);
}
a {
  color: var(--primary);
}
</style>
