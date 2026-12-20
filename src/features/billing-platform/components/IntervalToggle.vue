<template>
  <div class="bp-seg" role="group" aria-label="Ciclo de cobrança">
    <button
      type="button"
      :aria-pressed="modelValue === 'month'"
      @click="emit('update:modelValue', 'month')"
    >
      Mensal
    </button>
    <button
      type="button"
      :aria-pressed="modelValue === 'year'"
      @click="emit('update:modelValue', 'year')"
    >
      Anual <small>(-20%)</small>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { BillingInterval } from '@/domain'
defineProps<{ modelValue: BillingInterval }>()
const emit = defineEmits<{ 'update:modelValue': [value: BillingInterval] }>()
</script>
