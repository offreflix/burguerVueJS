<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Cadastro</span>
      <h1>Criar conta de cliente</h1>
      <p>Opcional: guarde seus dados e acompanhe seus pedidos.</p>
    </header>
    <form class="card box" novalidate @submit.prevent="submit">
      <UiField label="Nome" :error="errors.name" required>
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="name"
            class="control"
            autocomplete="name"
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
            autocomplete="email"
            :aria-describedby="describedBy"
          />
        </template>
      </UiField>
      <UiField label="Telefone (opcional)" :error="errors.phone" hint="Com DDD">
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="phone"
            class="control"
            type="tel"
            autocomplete="tel"
            inputmode="tel"
            :aria-describedby="describedBy"
            @input="phone = formatPhone(phone)"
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
            autocomplete="new-password"
            :aria-describedby="describedBy"
          />
        </template>
      </UiField>
      <p v-if="formError" class="formError" role="alert">{{ formError }}</p>
      <UiButton type="submit" :loading="loading" block>Criar conta</UiButton>
      <p class="links">Já tem conta? <RouterLink to="/login">Entrar</RouterLink></p>
    </form>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import { errorMessage } from '@/utils/errors'
import { formatPhone, isValidPhone } from '@/utils/validation'
import { safeRedirect, validateEmail, validatePassword } from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const router = useRouter()
const route = useRoute()
const account = useAuthAccountStore()
const name = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const loading = ref(false)
const formError = ref<string | null>(null)
const errors = reactive<{ name?: string; email?: string; phone?: string; password?: string }>({})

async function submit() {
  formError.value = null
  errors.name = name.value.trim() ? undefined : 'Informe seu nome.'
  errors.email = validateEmail(email.value)
  errors.phone = phone.value && !isValidPhone(phone.value) ? 'Telefone inválido.' : undefined
  errors.password = validatePassword(password.value)
  if (Object.values(errors).some(Boolean)) return
  loading.value = true
  try {
    await account.signUp({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      phone: phone.value || undefined,
      role: 'customer',
    })
    await router.push(safeRedirect(route.query.redirect) ?? '/')
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.box {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 28rem;
  padding: 1.5rem;
}
.formError {
  color: var(--destructive);
  font-size: 0.875rem;
}
.links {
  text-align: center;
  font-size: 0.875rem;
}
</style>
