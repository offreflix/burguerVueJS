<template>
  <UiField label="Troco para quanto?" :hint="hint" :error="error">
    <template #default="{ id, describedBy, invalid }">
      <input
        :id="id"
        class="control"
        inputmode="decimal"
        placeholder="Sem troco"
        :value="text"
        :aria-invalid="invalid || undefined"
        :aria-describedby="describedBy"
        @input="onInput"
        @blur="touched = true"
      />
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { UiField } from '@/components/ui'
import { formatBRL, parseBRLToCents } from '@/utils/format'
import { changeAmount, validateChangeFor } from '../lib/cash'

const props = defineProps<{ totalCents: number; modelValue?: number }>()
const emit = defineEmits<{
  'update:modelValue': [cents: number | undefined]
  valid: [ok: boolean]
}>()

const text = ref(props.modelValue ? formatBRL(props.modelValue) : '')
const touched = ref(false)
const error = computed(() =>
  touched.value ? (validateChangeFor(props.modelValue, props.totalCents) ?? undefined) : undefined,
)
const hint = computed(() => {
  const change = changeAmount(props.modelValue, props.totalCents)
  return change > 0
    ? `Troco: ${formatBRL(change)}`
    : `Total ${formatBRL(props.totalCents)}. Deixe vazio se não precisa de troco.`
})

function onInput(e: Event) {
  text.value = (e.target as HTMLInputElement).value
  const cents = text.value.trim() ? parseBRLToCents(text.value) : undefined
  emit('update:modelValue', cents || undefined)
  emit('valid', validateChangeFor(cents || undefined, props.totalCents) === null)
}
</script>
