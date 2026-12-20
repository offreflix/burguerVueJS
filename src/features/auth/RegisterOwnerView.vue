<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Para lojistas</span>
      <h1>Cadastre sua hamburgueria</h1>
      <p>Crie sua conta e sua loja em um minuto. Teste grátis, sem cartão.</p>
    </header>
    <form class="card box" novalidate @submit.prevent="submit">
      <fieldset>
        <legend>Seus dados</legend>
        <UiField label="Seu nome" :error="errors.name" required>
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
        <UiField label="Telefone / WhatsApp" :error="errors.phone" hint="Com DDD">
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
        <p class="strength" aria-live="polite">
          Força da senha: <strong>{{ STRENGTH_LABELS[strength] }}</strong>
        </p>
      </fieldset>

      <fieldset>
        <legend>Sua loja</legend>
        <UiField label="Nome da loja" :error="errors.storeName" required>
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              v-model="storeName"
              class="control"
              :aria-describedby="describedBy"
              @input="onStoreName"
            />
          </template>
        </UiField>
        <UiField label="Endereço da loja" :error="errors.slug" :hint="slugHint" required>
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              v-model="slug"
              class="control"
              autocapitalize="none"
              spellcheck="false"
              :aria-describedby="describedBy"
              @input="onSlugInput"
            />
          </template>
        </UiField>
        <p v-if="slugState === 'ok'" class="ok" role="status">Endereço disponível.</p>
        <UiField label="Logo (opcional)" :error="errors.logo" hint="Imagem de até 1 MB">
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              class="control"
              type="file"
              accept="image/*"
              :aria-describedby="describedBy"
              @change="onLogo"
            />
          </template>
        </UiField>
        <img v-if="logoPreview" :src="logoPreview" alt="Prévia do logo" class="logo" />
      </fieldset>

      <p v-if="formError" class="formError" role="alert">{{ formError }}</p>
      <UiButton type="submit" :loading="loading" block>Criar minha loja</UiButton>
      <p class="links">Já tem conta? <RouterLink to="/login">Entrar</RouterLink></p>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { slugify } from '@/utils/format'
import { formatPhone, isValidPhone } from '@/utils/validation'
import {
  STRENGTH_LABELS,
  passwordStrength,
  validateEmail,
  validateLogo,
  validatePassword,
} from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const router = useRouter()
const account = useAuthAccountStore()
const name = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const storeName = ref('')
const slug = ref('')
const slugTouched = ref(false)
const slugState = ref<'idle' | 'checking' | 'ok' | 'taken'>('idle')
const logoFile = ref<File | null>(null)
const logoPreview = ref<string | null>(null)
const loading = ref(false)
const formError = ref<string | null>(null)
const errors = reactive<{
  name?: string
  email?: string
  phone?: string
  password?: string
  storeName?: string
  slug?: string
  logo?: string
}>({})

const strength = computed(() => passwordStrength(password.value))
const slugHint = computed(() =>
  slugState.value === 'checking' ? 'Verificando…' : `Seu link: /${slug.value || 'sua-loja'}`,
)

let slugTimer: ReturnType<typeof setTimeout> | null = null
function checkSlug() {
  if (slugTimer) clearTimeout(slugTimer)
  errors.slug = undefined
  if (!slug.value) {
    slugState.value = 'idle'
    return
  }
  slugState.value = 'checking'
  slugTimer = setTimeout(async () => {
    const wanted = slug.value
    try {
      const free = await services.tenants.isSlugAvailable(wanted)
      if (wanted !== slug.value) return
      slugState.value = free ? 'ok' : 'taken'
      errors.slug = free ? undefined : 'Este endereço já está em uso.'
    } catch {
      slugState.value = 'idle'
    }
  }, 300)
}
function onStoreName() {
  if (!slugTouched.value) {
    slug.value = slugify(storeName.value)
    checkSlug()
  }
}
function onSlugInput() {
  slugTouched.value = true
  slug.value = slugify(slug.value)
  checkSlug()
}
function onLogo(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0] ?? null
  errors.logo = file ? validateLogo(file) : undefined
  if (logoPreview.value) URL.revokeObjectURL(logoPreview.value)
  logoFile.value = errors.logo ? null : file
  logoPreview.value = logoFile.value ? URL.createObjectURL(logoFile.value) : null
}
onBeforeUnmount(() => {
  if (slugTimer) clearTimeout(slugTimer)
  if (logoPreview.value) URL.revokeObjectURL(logoPreview.value)
})

async function submit() {
  formError.value = null
  errors.name = name.value.trim() ? undefined : 'Informe seu nome.'
  errors.email = validateEmail(email.value)
  errors.phone = phone.value && !isValidPhone(phone.value) ? 'Telefone inválido.' : undefined
  errors.password = validatePassword(password.value)
  errors.storeName = storeName.value.trim() ? undefined : 'Informe o nome da loja.'
  if (!slug.value) errors.slug = 'Informe o endereço da loja.'
  else if (slugState.value === 'taken') errors.slug = 'Este endereço já está em uso.'
  if (
    [
      errors.name,
      errors.email,
      errors.phone,
      errors.password,
      errors.storeName,
      errors.slug,
      errors.logo,
    ].some(Boolean)
  )
    return
  loading.value = true
  try {
    if (!(await services.tenants.isSlugAvailable(slug.value))) {
      slugState.value = 'taken'
      errors.slug = 'Este endereço já está em uso.'
      return
    }
    // O serviço deriva o slug do `tenantName`: passamos o slug escolhido e ajustamos o nome depois.
    const session = await account.signUp({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      phone: phone.value || undefined,
      role: 'owner',
      tenantName: slug.value,
    })
    const tenantId = session.user.tenantId
    if (tenantId) {
      const patch: { name: string; logo?: string; contact?: { phone?: string; email?: string } } = {
        name: storeName.value.trim(),
        contact: { phone: phone.value || undefined, email: email.value.trim() },
      }
      if (logoFile.value) {
        try {
          patch.logo = await services.menu.uploadImage(tenantId, logoFile.value)
        } catch {
          /* logo é opcional: pode ser enviado depois em Configurações */
        }
      }
      await services.tenants.update(tenantId, patch)
    }
    await router.push('/admin/settings?welcome=1')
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
  gap: 1.25rem;
  max-width: 32rem;
  padding: 1.5rem;
}
fieldset {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  border: 0;
  padding: 0;
  margin: 0;
}
legend {
  font-family: var(--font-heading);
  font-weight: 600;
  margin-bottom: 0.75rem;
}
.strength {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.ok {
  font-size: 0.8125rem;
  color: var(--success);
}
.logo {
  width: 5rem;
  height: 5rem;
  object-fit: cover;
  border-radius: var(--radius);
  border: 1px solid var(--border);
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
