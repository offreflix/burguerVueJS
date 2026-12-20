<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Acesso</span>
      <h1>Entrar</h1>
      <p>
        Esqueleto da feature <code>auth</code>. Contas demo: owner@burguerstation.test,
        admin@burguer.test (senha demo123).
      </p>
    </header>
    <form class="loginForm card" @submit.prevent="submit">
      <UiField label="E-mail" :error="error ?? undefined">
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="email"
            class="control"
            type="email"
            autocomplete="username"
            :aria-describedby="describedBy"
            required
          />
        </template>
      </UiField>
      <UiField label="Senha">
        <template #default="{ id }">
          <input
            :id="id"
            v-model="password"
            class="control"
            type="password"
            autocomplete="current-password"
            required
          />
        </template>
      </UiField>
      <UiButton type="submit" :loading="loading">Entrar</UiButton>
    </form>
  </section>
</template>

<script setup lang="ts">
// TODO(agent-1): refinar (validação, cadastro, recuperação de senha, redirecionamento por papel).
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'

const route = useRoute()
const router = useRouter()
const sessionStore = useSessionStore()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

async function submit() {
  loading.value = true
  error.value = null
  try {
    const session = await services.auth.signIn({ email: email.value, password: password.value })
    sessionStore.session = session
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    await router.push(
      redirect?.startsWith('/')
        ? redirect
        : session.user.role === 'superadmin'
          ? '/platform'
          : '/admin',
    )
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.loginForm {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 24rem;
  padding: 1.5rem;
}
</style>
