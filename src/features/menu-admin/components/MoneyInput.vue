<template>
  <input
    :id="id"
    class="control money"
    type="text"
    inputmode="numeric"
    autocomplete="off"
    :value="formatBRL(modelValue)"
    :aria-label="ariaLabel"
    :aria-invalid="invalid || undefined"
    :aria-describedby="describedBy"
    @input="onInput"
    @focus="($event.target as HTMLInputElement).select()"
  />
</template>

<script setup lang="ts">
import { formatBRL } from '@/utils/format'
import { digitsToCents } from '../logic'

defineProps<{
  modelValue: number
  id?: string
  ariaLabel?: string
  invalid?: boolean
  describedBy?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [cents: number] }>()

function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const cents = digitsToCents(el.value)
  el.value = formatBRL(cents)
  emit('update:modelValue', cents)
}
</script>

<style scoped>
.money {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
