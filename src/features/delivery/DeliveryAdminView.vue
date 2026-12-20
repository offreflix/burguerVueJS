<template>
  <div class="page">
    <header class="page-header">
      <h1>Entrega e retirada</h1>
      <p>Gerencie zonas de entrega, taxas, pedido mínimo e as regras de retirada.</p>
    </header>

    <UiSpinner v-if="loading" label="Carregando" />
    <p v-else-if="loadError" class="err" role="alert">{{ loadError }}</p>

    <template v-else>
      <section class="card box" aria-labelledby="cfg-title">
        <h2 id="cfg-title" class="h2">Configurações gerais</h2>
        <form class="cfg" @submit.prevent="saveCfg">
          <label class="check"
            ><input v-model="cfg.deliveryEnabled" type="checkbox" /> Entrega habilitada</label
          >
          <label class="check"
            ><input v-model="cfg.pickupEnabled" type="checkbox" /> Retirada habilitada</label
          >
          <UiField v-model="cfg.pickupAddress" label="Endereço de retirada" />
          <div class="two">
            <UiField
              v-model="freeText"
              label="Frete grátis acima de (R$)"
              hint="0 desativa o frete grátis"
            />
            <UiField v-model="prepText" label="Tempo médio de preparo (min)" type="number" />
          </div>
          <p v-if="cfgError" class="err" role="alert">{{ cfgError }}</p>
          <p v-if="cfgSaved" class="okMsg" role="status">Configurações salvas.</p>
          <div><UiButton type="submit" :loading="cfgSaving">Salvar configurações</UiButton></div>
        </form>
      </section>

      <section class="card box" aria-labelledby="zones-title">
        <div class="bar">
          <h2 id="zones-title" class="h2">Zonas de entrega</h2>
          <UiButton size="sm" @click="openNew">Nova zona</UiButton>
        </div>
        <UiEmptyState
          v-if="!zones.length"
          title="Nenhuma zona cadastrada"
          description="Crie uma zona para começar a entregar."
        />
        <ul v-else class="list">
          <li v-for="z in zones" :key="z.id" class="row">
            <div class="grow">
              <p class="name">
                {{ z.name }}
                <UiBadge :tone="z.active ? 'success' : 'neutral'">{{
                  z.active ? 'Ativa' : 'Inativa'
                }}</UiBadge>
              </p>
              <p class="meta">
                {{ formatBRL(z.feeCents) }} · mínimo {{ formatBRL(z.minOrderCents) }} ·
                {{ z.etaMinutes }} min
              </p>
              <p class="meta">
                {{ z.neighborhoods.join(', ') || 'Sem bairros'
                }}<template v-if="z.zipPrefixes.length">
                  · CEP {{ z.zipPrefixes.join(', ') }}</template
                >
              </p>
            </div>
            <UiButton
              size="sm"
              variant="secondary"
              :aria-label="`Editar ${z.name}`"
              @click="openEdit(z)"
              >Editar</UiButton
            >
            <UiButton
              size="sm"
              variant="destructive"
              :aria-label="`Excluir ${z.name}`"
              @click="remove(z)"
              >Excluir</UiButton
            >
          </li>
        </ul>
      </section>
    </template>

    <UiModal v-model="modal" :title="form.id ? 'Editar zona' : 'Nova zona'">
      <form id="zone-form" class="zoneForm" novalidate @submit.prevent="saveZone">
        <UiField v-model="form.name" label="Nome" required :error="errors.name" />
        <UiField
          v-model="form.neighborhoods"
          label="Bairros"
          hint="Separe por vírgula"
          :error="errors.neighborhoods"
        />
        <UiField
          v-model="form.zipPrefixes"
          label="Prefixos de CEP"
          hint="Ex.: 01310, 01311 (5 dígitos)"
        />
        <div class="two">
          <UiField v-model="form.fee" label="Taxa (R$)" required :error="errors.fee" />
          <UiField v-model="form.min" label="Pedido mínimo (R$)" required :error="errors.min" />
        </div>
        <UiField
          v-model="form.eta"
          label="Tempo estimado (min)"
          type="number"
          required
          :error="errors.eta"
        />
        <label class="check"><input v-model="form.active" type="checkbox" /> Zona ativa</label>
        <p v-if="saveError" class="err" role="alert">{{ saveError }}</p>
      </form>
      <template #footer>
        <UiButton variant="ghost" @click="modal = false">Cancelar</UiButton>
        <UiButton type="submit" form="zone-form" :loading="saving">Salvar</UiButton>
      </template>
    </UiModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { UiBadge, UiButton, UiEmptyState, UiField, UiModal, UiSpinner } from '@/components/ui'
import type { DeliveryZone } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import { formatBRL, parseBRLToCents } from '@/utils/format'
import { zoneFromForm, zoneToForm, emptyZoneForm, type ZoneForm } from './zoneForm'

const session = useSessionStore()
const tenantId = () => session.tenantId ?? ''

const loading = ref(true)
const loadError = ref<string | null>(null)
const zones = ref<DeliveryZone[]>([])

const cfg = reactive({
  deliveryEnabled: true,
  pickupEnabled: true,
  pickupAddress: '',
})
const freeText = ref('0')
const prepText = ref('20')
const cfgSaving = ref(false)
const cfgSaved = ref(false)
const cfgError = ref<string | null>(null)

const modal = ref(false)
const saving = ref(false)
const saveError = ref<string | null>(null)
const form = reactive<ZoneForm>(emptyZoneForm())
const errors = reactive<Record<string, string | undefined>>({})

async function load() {
  loading.value = true
  loadError.value = null
  try {
    const t = tenantId()
    const [z, s] = await Promise.all([
      services.delivery.listZones(t),
      services.delivery.getSettings(t),
    ])
    zones.value = z
    cfg.deliveryEnabled = s.deliveryEnabled
    cfg.pickupEnabled = s.pickupEnabled
    cfg.pickupAddress = s.pickupAddress
    freeText.value = (s.freeShippingAboveCents / 100).toFixed(2).replace('.', ',')
    prepText.value = String(s.prepMinutes)
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function saveCfg() {
  cfgSaving.value = true
  cfgSaved.value = false
  cfgError.value = null
  try {
    const prep = Math.round(Number(prepText.value))
    if (!Number.isFinite(prep) || prep < 0) throw new Error('Informe um tempo de preparo válido.')
    const free = freeText.value.trim() ? parseBRLToCents(freeText.value) : 0
    if (!Number.isFinite(free) || free < 0)
      throw new Error('Informe um valor válido para o frete grátis.')
    await services.delivery.saveSettings(tenantId(), {
      deliveryEnabled: cfg.deliveryEnabled,
      pickupEnabled: cfg.pickupEnabled,
      pickupAddress: cfg.pickupAddress.trim(),
      freeShippingAboveCents: free,
      prepMinutes: prep,
    })
    cfgSaved.value = true
  } catch (e) {
    cfgError.value = errorMessage(e)
  } finally {
    cfgSaving.value = false
  }
}

function resetErrors() {
  for (const k of Object.keys(errors)) delete errors[k]
  saveError.value = null
}

function openNew() {
  resetErrors()
  Object.assign(form, emptyZoneForm())
  modal.value = true
}

function openEdit(z: DeliveryZone) {
  resetErrors()
  Object.assign(form, zoneToForm(z))
  modal.value = true
}

async function saveZone() {
  resetErrors()
  const { zone, errors: errs } = zoneFromForm(form)
  Object.assign(errors, errs)
  if (!zone) return
  saving.value = true
  try {
    await services.delivery.saveZone(tenantId(), zone)
    modal.value = false
    zones.value = await services.delivery.listZones(tenantId())
  } catch (e) {
    saveError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

async function remove(z: DeliveryZone) {
  if (!window.confirm(`Excluir a zona "${z.name}"?`)) return
  try {
    await services.delivery.deleteZone(tenantId(), z.id)
    zones.value = zones.value.filter((x) => x.id !== z.id)
  } catch (e) {
    loadError.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.box {
  padding: 1.25rem;
}
.h2 {
  font-family: var(--font-heading);
  font-size: 1.0625rem;
  font-weight: 600;
  margin-bottom: 0.75rem;
}
.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cfg,
.zoneForm {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
}
.list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 0;
  border-top: 1px solid var(--border);
}
.grow {
  flex: 1;
  min-width: 0;
}
.name {
  font-weight: 600;
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.meta {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
  font-size: 0.875rem;
}
.okMsg {
  color: var(--success);
  font-size: 0.875rem;
}
</style>
