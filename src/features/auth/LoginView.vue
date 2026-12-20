<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Acesso</span>
      <h1>Entrar</h1>
      <p>Acesse o painel da sua loja ou a sua conta de cliente.</p>
    </header>

    <p v-if="account.expired" class="notice" role="status">
      Sua sessão expirou. Entre novamente para continuar.
    </p>

    <form class="loginForm card" novalidate @submit.prevent="submit(email, password)">
      <UiField label="E-mail" :error="errors.email" required>
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="email"
            class="control"
            type="email"
            autocomplete="username"
            :aria-describedby="describedBy"
            :aria-invalid="!!errors.email || undefined"
          />
        </template>
      </UiField>
      <UiField label="Senha" :error="errors.password" required>
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="password"
            class="control"
            type="password"
            autocomplete="current-password"
            :aria-describedby="describedBy"
            :aria-invalid="!!errors.password || undefined"
          />
        </template>
      </UiField>
      <p v-if="formError" class="formError" role="alert">{{ formError }}</p>
      <UiButton type="submit" :loading="loading" block>Entrar</UiButton>
      <p class="links">
        <RouterLink to="/forgot-password">Esqueci minha senha</RouterLink>
      </p>
      <p class="links">
        Tem uma hamburgueria? <RouterLink to="/register">Cadastre sua loja</RouterLink><br />
        Quer pedir? <RouterLink to="/register/cliente">Crie sua conta de cliente</RouterLink>
      </p>
    </form>

    <section class="demo card" aria-labelledby="demo-title">
      <h2 id="demo-title">Contas demo</h2>
      <p class="muted">
        Ambiente de demonstração (dados no seu navegador). Senha de todas:
        <code>{{ DEMO_PASSWORD }}</code>
      </p>
      <ul>
        <li v-for="a in DEMO_ACCOUNTS" :key="a.email">
          <span>
            <strong>{{ a.label }}</strong>
            <span class="muted"> — {{ a.email }}</span>
          </span>
          <UiButton
            variant="secondary"
            size="sm"
            :disabled="loading"
            @click="submit(a.email, DEMO_PASSWORD)"
          >
            Entrar como demo
          </UiButton>
        </li>
      </ul>
    </section>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import { errorMessage } from '@/utils/errors'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, homeForRole, safeRedirect, validateEmail } from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const route = useRoute()
const router = useRouter()
const account = useAuthAccountStore()
const email = ref('')
const password = ref('')
const loading = ref(false)
const formError = ref<string | null>(null)
const errors = reactive<{ email?: string; password?: string }>({})

async function submit(mail: string, pass: string) {
  formError.value = null
  errors.email = validateEmail(mail)
  errors.password = pass ? undefined : 'Informe a senha.'
  if (errors.email || errors.password) return
  loading.value = true
  try {
    const session = await account.signIn(mail, pass)
    const redirect = safeRedirect(route.query.redirect)
    await router.push(redirect ?? homeForRole(session.user.role))
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.loginForm,
.demo {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 28rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
}
.formError,
.notice {
  font-size: 0.875rem;
}
.formError {
  color: var(--destructive);
}
.notice {
  max-width: 28rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--warning);
  border-radius: var(--radius);
  margin-bottom: 1rem;
}
.links {
  font-size: 0.875rem;
  text-align: center;
}
.muted {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.demo h2 {
  font-size: 1.125rem;
}
.demo ul {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
}
.demo li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}
</style>
