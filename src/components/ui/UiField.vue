<template>
  <div class="field uiField" :class="{ invalid: !!error }">
    <label :for="id" class="label">
      {{ label }}<span v-if="required" class="req" aria-hidden="true"> *</span>
    </label>
    <slot :id="id" :described-by="describedBy" :invalid="!!error">
      <input
        :id="id"
        class="control"
        :type="type"
        :value="modelValue"
        :required="required"
        :aria-invalid="!!error || undefined"
        :aria-describedby="describedBy"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
    </slot>
    <p v-if="hint && !error" :id="hintId" class="hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    modelValue?: string
    type?: string
    hint?: string
    error?: string
    required?: boolean
  }>(),
  { type: 'text', modelValue: undefined, hint: undefined, error: undefined },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()
const hintId = `${id}-hint`
const errorId = `${id}-error`
const describedBy = computed(() => (props.error ? errorId : props.hint ? hintId : undefined))
</script>

<style scoped>
.label {
  font-size: 0.875rem;
  font-weight: 500;
}
.req {
  color: var(--destructive);
}
.hint {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.error {
  font-size: 0.8125rem;
  color: var(--destructive);
}
.invalid :deep(.control) {
  border-color: var(--destructive);
}
</style>
