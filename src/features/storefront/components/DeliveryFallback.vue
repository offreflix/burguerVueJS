<template>
  <div class="grid">
    <div class="row">
      <UiField label="CEP" required :error="errors?.zip">
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            class="control"
            inputmode="numeric"
            autocomplete="postal-code"
            :value="formatCEP(model.address?.zip ?? '')"
            :aria-describedby="describedBy"
            @input="set('zip', onlyDigits(($event.target as HTMLInputElement).value))"
          />
        </template>
      </UiField>
      <UiButton variant="secondary" :loading="busy" @click="lookup">Buscar CEP</UiButton>
    </div>
    <p v-if="msg" class="hint" role="status">{{ msg }}</p>
    <UiField
      label="Rua"
      required
      :error="errors?.street"
      :model-value="model.address?.street"
      @update:model-value="set('street', $event)"
    />
    <div class="row">
      <UiField
        label="Número"
        required
        :error="errors?.number"
        :model-value="model.address?.number"
        @update:model-value="set('number', $event)"
      />
      <UiField
        label="Complemento"
        :model-value="model.address?.complement"
        @update:model-value="set('complement', $event)"
      />
    </div>
    <UiField
      label="Bairro"
      required
      :error="errors?.neighborhood"
      :model-value="model.address?.neighborhood"
      @update:model-value="set('neighborhood', $event)"
    />
    <div class="row">
      <UiField
        label="Cidade"
        required
        :error="errors?.city"
        :model-value="model.address?.city"
        @update:model-value="set('city', $event)"
      />
      <UiField
        label="UF"
        required
        :error="errors?.state"
        :model-value="model.address?.state"
        @update:model-value="set('state', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { UiButton, UiField } from '@/components/ui'
import type { Address } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatCEP, isValidCEP, onlyDigits } from '@/utils/validation'
import type { DeliverySelection } from '../registry'

defineProps<{
  tenantId: string
  subtotalCents: number
  errors?: Record<string, string>
}>()
const model = defineModel<DeliverySelection>({ required: true })

const busy = ref(false)
const msg = ref('')

function set(key: keyof Address, value: string) {
  const address = { ...(model.value.address ?? {}), [key]: value } as Address
  model.value = { address, quote: undefined }
}

async function lookup() {
  msg.value = ''
  if (!isValidCEP(model.value.address?.zip ?? '')) {
    msg.value = 'Digite um CEP válido (8 dígitos).'
    return
  }
  busy.value = true
  try {
    const r = await services.delivery.lookupCep(onlyDigits(model.value.address?.zip ?? ''))
    if (!r) msg.value = 'CEP não encontrado. Preencha o endereço manualmente.'
    else {
      model.value = {
        address: { ...(model.value.address ?? {}), ...r } as Address,
        quote: undefined,
      }
      msg.value = 'Endereço encontrado.'
    }
  } catch (e) {
    msg.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.grid {
  display: grid;
  gap: 0.75rem;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  align-items: end;
}
.hint {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
</style>
