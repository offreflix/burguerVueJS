<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Administração</span>
      <h1>Configurações da loja</h1>
      <p v-if="welcome" class="welcome" role="status">
        Loja criada! Complete as informações abaixo para começar a vender.
      </p>
    </header>

    <TenantPicker @change="load" />

    <UiEmptyState
      v-if="account.needsTenantPick"
      title="Selecione uma loja"
      description="Escolha acima a loja que deseja configurar."
    />
    <p v-else-if="loading" role="status"><UiSpinner label="Carregando configurações" /></p>
    <p v-else-if="loadError" class="formError" role="alert">{{ loadError }}</p>

    <form v-else-if="tenant" class="stack" novalidate @submit.prevent="save">
      <div class="card block">
        <h2>Status da loja</h2>
        <p>
          Agora:
          <UiBadge :tone="open ? 'success' : 'danger'">{{ open ? 'Aberta' : 'Fechada' }}</UiBadge>
        </p>
        <label class="check">
          <input v-model="paused" type="checkbox" />
          Pausar pedidos manualmente (loja fechada mesmo dentro do horário)
        </label>
      </div>

      <div class="card block">
        <h2>Identidade</h2>
        <UiField label="Nome da loja" :error="errors.name" required>
          <template #default="{ id, describedBy }">
            <input :id="id" v-model="name" class="control" :aria-describedby="describedBy" />
          </template>
        </UiField>
        <UiField label="Telefone / WhatsApp" :error="errors.phone">
          <template #default="{ id, describedBy }">
            <input
              :id="id"
              v-model="phone"
              class="control"
              type="tel"
              inputmode="tel"
              :aria-describedby="describedBy"
              @input="phone = formatPhone(phone)"
            />
          </template>
        </UiField>
        <UiField label="Logo" :error="errors.logo" hint="Imagem de até 1 MB">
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
        <div v-if="logo" class="logoRow">
          <img :src="logo" alt="Logo atual da loja" class="logo" />
          <UiButton variant="ghost" size="sm" @click="logo = undefined">Remover logo</UiButton>
        </div>
      </div>

      <div class="card block">
        <h2>Cores do tema</h2>
        <div class="colorRow">
          <label :for="colorId">Cor principal</label>
          <input
            :id="colorId"
            type="color"
            :value="pickerValue"
            aria-describedby="color-hint"
            @input="onColor"
          />
          <button
            v-for="c in PRESETS"
            :key="c.value"
            type="button"
            class="swatch"
            :style="{ background: c.value }"
            :aria-label="`Usar cor ${c.name}`"
            :aria-pressed="primary === c.value"
            @click="primary = c.value"
          />
        </div>
        <p id="color-hint" class="muted">Valor atual: {{ primary }}</p>
        <p class="preview" :style="{ background: primary, color: previewFg }">
          Prévia do botão da loja
        </p>
      </div>

      <div class="card block">
        <h2>Horário de funcionamento</h2>
        <p v-if="errors.hours" class="formError" role="alert">{{ errors.hours }}</p>
        <ul class="hours">
          <li v-for="h in hours" :key="h.weekday">
            <span class="day">{{ WEEKDAYS[h.weekday] }}</span>
            <label class="check">
              <input v-model="h.closed" type="checkbox" />
              Fechado
            </label>
            <label>
              <span class="sr">Abre, {{ WEEKDAYS[h.weekday] }}</span>
              <input v-model="h.open" class="control" type="time" :disabled="h.closed" />
            </label>
            <span aria-hidden="true">às</span>
            <label>
              <span class="sr">Fecha, {{ WEEKDAYS[h.weekday] }}</span>
              <input v-model="h.close" class="control" type="time" :disabled="h.closed" />
            </label>
          </li>
        </ul>
      </div>

      <p v-if="saveError" class="formError" role="alert">{{ saveError }}</p>
      <p v-if="saved" class="ok" role="status">Configurações salvas.</p>
      <div>
        <UiButton type="submit" :loading="saving">Salvar configurações</UiButton>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, useId } from 'vue'
import { useRoute } from 'vue-router'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiField from '@/components/ui/UiField.vue'
import UiSpinner from '@/components/ui/UiSpinner.vue'
import type { BusinessHours, Tenant } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatPhone, isValidPhone } from '@/utils/validation'
import TenantPicker from './components/TenantPicker.vue'
import {
  WEEKDAYS,
  foregroundFor,
  isHexColor,
  isOpenNow,
  normalizeHours,
  validateHours,
  validateLogo,
} from './lib'
import { useAuthAccountStore } from './stores/authAccount'

const PRESETS = [
  { name: 'Índigo', value: '#4f46e5' },
  { name: 'Vermelho', value: '#dc2626' },
  { name: 'Laranja', value: '#ea580c' },
  { name: 'Verde', value: '#16a34a' },
  { name: 'Preto', value: '#171717' },
]

const route = useRoute()
const account = useAuthAccountStore()
const colorId = useId()
const welcome = computed(() => route.query.welcome === '1')

const tenant = ref<Tenant | null>(null)
const loading = ref(false)
const loadError = ref<string | null>(null)
const saving = ref(false)
const saved = ref(false)
const saveError = ref<string | null>(null)

const name = ref('')
const phone = ref('')
const logo = ref<string | undefined>()
const primary = ref('#4f46e5')
const paused = ref(false)
const hours = ref<BusinessHours[]>([])
const errors = reactive<{ name?: string; phone?: string; logo?: string; hours?: string }>({})

const pickerValue = computed(() => (isHexColor(primary.value) ? primary.value : '#4f46e5'))
const previewFg = computed(() => foregroundFor(pickerValue.value))
const open = computed(() => isOpenNow({ hours: hours.value, paused: paused.value }))

function onColor(e: Event) {
  primary.value = (e.target as HTMLInputElement).value
}

function onLogo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  errors.logo = file ? validateLogo(file) : undefined
  if (!file || errors.logo || !tenant.value) return
  services.menu
    .uploadImage(tenant.value.id, file)
    .then((url) => (logo.value = url))
    .catch((err) => (errors.logo = errorMessage(err)))
}

function fill(t: Tenant) {
  tenant.value = t
  name.value = t.name
  phone.value = t.contact.phone ? formatPhone(t.contact.phone) : ''
  logo.value = t.logo
  primary.value = t.theme.primary
  paused.value = !!t.paused
  hours.value = normalizeHours(t.hours)
}

async function load() {
  tenant.value = null
  const id = account.tenantId
  if (!id) return
  loading.value = true
  loadError.value = null
  try {
    const t = await services.tenants.getById(id)
    if (t) fill(t)
    else loadError.value = 'Loja não encontrada.'
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function save() {
  const t = tenant.value
  if (!t) return
  saved.value = false
  saveError.value = null
  errors.name = name.value.trim() ? undefined : 'Informe o nome da loja.'
  errors.phone = phone.value && !isValidPhone(phone.value) ? 'Telefone inválido.' : undefined
  errors.hours = validateHours(hours.value)
  if (errors.name || errors.phone || errors.hours || errors.logo) return
  saving.value = true
  try {
    const updated = await services.tenants.update(t.id, {
      name: name.value.trim(),
      logo: logo.value,
      paused: paused.value,
      hours: hours.value.map((h) => ({ ...h })),
      theme: {
        ...t.theme,
        primary: primary.value,
        primaryForeground: isHexColor(primary.value) ? foregroundFor(primary.value) : undefined,
      },
      contact: { ...t.contact, phone: phone.value ? phone.value.replace(/\D/g, '') : undefined },
    })
    fill(updated)
    saved.value = true
  } catch (e) {
    saveError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  account.startExpiryWatch()
  void load()
})
</script>

<style scoped>
.stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 40rem;
}
.block {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
}
.block h2 {
  font-size: 1.125rem;
}
.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
}
.logoRow,
.colorRow {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.logo {
  width: 4rem;
  height: 4rem;
  object-fit: cover;
  border-radius: var(--radius);
  border: 1px solid var(--border);
}
.swatch {
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  border: 2px solid var(--border);
  cursor: pointer;
}
.swatch[aria-pressed='true'] {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.swatch:focus-visible,
input[type='color']:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.preview {
  padding: 0.625rem 1rem;
  border-radius: 9999px;
  text-align: center;
  font-weight: 500;
}
.hours {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.hours li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.day {
  width: 5.5rem;
  font-weight: 500;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.muted {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}
.welcome {
  color: var(--success);
}
.ok {
  color: var(--success);
  font-size: 0.875rem;
}
.formError {
  color: var(--destructive);
  font-size: 0.875rem;
}
</style>
