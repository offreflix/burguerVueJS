<template>
  <UiModal
    :model-value="modelValue"
    :title="promotion ? 'Editar promoção' : 'Nova promoção'"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <form id="promotionForm" class="form" novalidate @submit.prevent="submit">
      <UiField v-model="f.name" label="Nome" required :error="errors.name" />

      <UiField label="Tipo" required>
        <template #default="{ id }">
          <select :id="id" v-model="f.kind" class="control">
            <option value="buy_x_pay_y">Leve X, pague Y</option>
            <option value="combo">Combo com preço fechado</option>
          </select>
        </template>
      </UiField>

      <div v-if="f.kind === 'buy_x_pay_y'" class="row">
        <UiField v-model="f.buy" label="Leve" type="number" required :error="errors.buy" />
        <UiField v-model="f.pay" label="Pague" type="number" required :error="errors.pay" />
      </div>
      <UiField
        v-else
        v-model="f.comboPrice"
        label="Preço do combo (R$)"
        required
        :error="errors.comboPrice"
        hint="Preço total de 1 unidade de cada produto selecionado. Ex.: 42,90"
      />

      <fieldset class="fs">
        <legend>{{ f.kind === 'combo' ? 'Produtos do combo' : 'Produtos elegíveis' }} *</legend>
        <label v-for="p in products" :key="p.id" class="chk">
          <input v-model="f.productIds" type="checkbox" :value="p.id" /> {{ p.name }}
          <small>{{ formatBRL(p.priceCents) }}</small>
        </label>
        <p v-if="!products.length" class="hint">Nenhum produto cadastrado.</p>
        <p v-if="errors.productIds" class="err" role="alert">{{ errors.productIds }}</p>
      </fieldset>

      <div class="row">
        <UiField v-model="f.startsAt" label="Válida a partir de" type="date" />
        <UiField v-model="f.expiresAt" label="Válida até" type="date" :error="errors.expiresAt" />
      </div>

      <label class="chk"><input v-model="f.active" type="checkbox" /> Promoção ativa</label>
      <p v-if="formError" class="err" role="alert">{{ formError }}</p>
    </form>
    <template #footer>
      <UiButton variant="ghost" @click="emit('update:modelValue', false)">Cancelar</UiButton>
      <UiButton type="submit" form="promotionForm" :loading="saving">Salvar</UiButton>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { Product, Promotion } from '@/domain'
import { UiButton, UiField, UiModal } from '@/components/ui'
import { errorMessage } from '@/utils/errors'
import { formatBRL } from '@/utils/format'
import {
  blankPromotionForm,
  formToPromotionDraft,
  promotionToForm,
  type PromotionFormDraft,
} from '../lib/promotionForm'

const props = defineProps<{
  modelValue: boolean
  promotion?: Promotion | null
  products: Product[]
  save: (draft: PromotionFormDraft) => Promise<void>
}>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const f = reactive(blankPromotionForm())
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)

watch(
  () => [props.modelValue, props.promotion] as const,
  ([open, p]) => {
    if (!open) return
    errors.value = {}
    formError.value = ''
    Object.assign(f, p ? promotionToForm(p) : blankPromotionForm())
  },
  { immediate: true },
)

async function submit() {
  const r = formToPromotionDraft(f)
  errors.value = 'errors' in r ? r.errors : {}
  formError.value = ''
  if ('errors' in r) return
  saving.value = true
  try {
    await props.save(r)
    emit('update:modelValue', false)
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.form {
  display: grid;
  gap: 0.875rem;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.fs {
  display: grid;
  gap: 0.375rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.5rem 0.75rem 0.75rem;
}
.fs legend {
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0 0.25rem;
}
.hint {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.chk {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
}
.chk small {
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
  font-size: 0.875rem;
}
</style>
