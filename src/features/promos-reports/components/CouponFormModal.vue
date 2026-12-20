<template>
  <UiModal
    :model-value="modelValue"
    :title="coupon ? 'Editar cupom' : 'Novo cupom'"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <form id="couponForm" class="form" novalidate @submit.prevent="submit">
      <UiField
        v-model="f.code"
        label="Código"
        required
        :error="errors.code"
        hint="Ex.: BEMVINDO10 (3 a 20 caracteres)"
      />
      <UiField v-model="f.description" label="Descrição interna" />

      <UiField label="Tipo de desconto" required>
        <template #default="{ id }">
          <select :id="id" v-model="f.type" class="control">
            <option value="percent">Percentual (%)</option>
            <option value="fixed">Valor fixo (R$)</option>
            <option value="free_shipping">Frete grátis</option>
          </select>
        </template>
      </UiField>

      <UiField
        v-if="f.type !== 'free_shipping'"
        v-model="f.value"
        :label="f.type === 'percent' ? 'Desconto (%)' : 'Desconto (R$)'"
        required
        :type="f.type === 'percent' ? 'number' : 'text'"
        :error="errors.value"
        :hint="f.type === 'fixed' ? 'Ex.: 5,00' : undefined"
      />
      <UiField
        v-model="f.minOrder"
        label="Pedido mínimo (R$)"
        :error="errors.minOrder"
        hint="Vazio = sem mínimo"
      />

      <div class="row">
        <UiField
          v-model="f.maxUses"
          label="Limite total de usos"
          type="number"
          :error="errors.maxUses"
          hint="Vazio = ilimitado"
        />
        <UiField
          v-model="f.perCustomerLimit"
          label="Limite por cliente"
          type="number"
          :error="errors.perCustomerLimit"
          hint="Vazio = ilimitado"
        />
      </div>

      <div class="row">
        <UiField v-model="f.startsAt" label="Válido a partir de" type="date" />
        <UiField v-model="f.expiresAt" label="Válido até" type="date" :error="errors.expiresAt" />
      </div>

      <fieldset class="fs">
        <legend>Dias da semana</legend>
        <p class="hint">Nenhum marcado = todos os dias.</p>
        <label v-for="(d, i) in WEEKDAYS" :key="d" class="chk">
          <input v-model="f.weekdays" type="checkbox" :value="i" /> {{ d }}
        </label>
      </fieldset>

      <div class="row">
        <UiField v-model="f.startTime" label="Horário inicial" type="time" :error="errors.time" />
        <UiField v-model="f.endTime" label="Horário final" type="time" />
      </div>

      <fieldset v-if="categories.length" class="fs">
        <legend>Categorias elegíveis</legend>
        <p class="hint">Nenhuma marcada = todas.</p>
        <label v-for="c in categories" :key="c.id" class="chk">
          <input v-model="f.categoryIds" type="checkbox" :value="c.id" /> {{ c.name }}
        </label>
      </fieldset>

      <label class="chk"
        ><input v-model="f.firstOrderOnly" type="checkbox" /> Somente primeira compra</label
      >
      <label class="chk"><input v-model="f.active" type="checkbox" /> Cupom ativo</label>

      <p v-if="formError" class="err" role="alert">{{ formError }}</p>
    </form>
    <template #footer>
      <UiButton variant="ghost" @click="emit('update:modelValue', false)">Cancelar</UiButton>
      <UiButton type="submit" form="couponForm" :loading="saving">Salvar</UiButton>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { Category, Coupon } from '@/domain'
import { UiButton, UiField, UiModal } from '@/components/ui'
import { errorMessage } from '@/utils/errors'
import {
  formatCentsInput,
  formToDraft,
  type CouponDraft,
  type CouponFormState,
} from '../lib/couponForm'

const props = defineProps<{
  modelValue: boolean
  coupon?: Coupon | null
  categories: Category[]
  save: (draft: CouponDraft) => Promise<void>
}>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const blank = (): CouponFormState => ({
  id: undefined,
  code: '',
  description: '',
  type: 'percent',
  value: '10',
  minOrder: '',
  maxUses: '',
  perCustomerLimit: '',
  startsAt: '',
  expiresAt: '',
  weekdays: [],
  startTime: '',
  endTime: '',
  categoryIds: [],
  firstOrderOnly: false,
  active: true,
})

const f = reactive<CouponFormState>(blank())
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)

watch(
  () => [props.modelValue, props.coupon] as const,
  ([open, c]) => {
    if (!open) return
    errors.value = {}
    formError.value = ''
    Object.assign(f, blank())
    if (c) {
      Object.assign(f, {
        id: c.id,
        code: c.code,
        description: c.description ?? '',
        type: c.type,
        value: c.type === 'fixed' ? formatCentsInput(c.value) : String(c.value),
        minOrder: c.minOrderCents ? formatCentsInput(c.minOrderCents) : '',
        maxUses: c.maxUses?.toString() ?? '',
        perCustomerLimit: c.perCustomerLimit?.toString() ?? '',
        startsAt: c.startsAt ? c.startsAt.slice(0, 10) : '',
        expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
        weekdays: [...(c.weekdays ?? [])],
        startTime: c.startTime ?? '',
        endTime: c.endTime ?? '',
        categoryIds: [...(c.categoryIds ?? [])],
        firstOrderOnly: !!c.firstOrderOnly,
        active: c.active,
      })
    }
  },
  { immediate: true },
)

async function submit() {
  const r = formToDraft(f)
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
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 1rem;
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
  width: 100%;
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.chk {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
}
.err {
  color: var(--destructive);
  font-size: 0.875rem;
}
</style>
