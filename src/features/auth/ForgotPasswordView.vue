<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Acesso</span>
      <h1>Recuperar senha</h1>
      <p>Informe seu e-mail e enviaremos um link para redefinir a senha.</p>
    </header>
    <div v-if="sent" class="card box" role="status">
      <p>
        Se existir uma conta para <strong>{{ email }}</strong>, você receberá o link em instantes.
      </p>
      <p class="muted">Demo: nenhum e-mail é enviado de verdade.</p>
      <UiButton to="/login" variant="secondary">Voltar ao login</UiButton>
    </div>
    <form v-else class="card box" novalidate @submit.prevent="submit">
      <UiField label="E-mail" :error="error ?? undefined" required>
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
      <UiButton type="submit" :loading="loading" block>Enviar link</UiButton>
      <p class="links"><RouterLink to="/login">Voltar ao login</RouterLink></p>
    </form>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { validateEmail } from './lib'

const email = ref('')
const error = ref<string | null>(null)
const loading = ref(false)
const sent = ref(false)

async function submit() {
  error.value = validateEmail(email.value) ?? null
  if (error.value) return
  loading.value = true
  try {
    await services.auth.requestPasswordReset(email.value.trim())
    sent.value = true
  } catch (e) {
    error.value = errorMessage(e)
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
.muted {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.links {
  text-align: center;
  font-size: 0.875rem;
}
</style>
