<template>
  <component
    :is="tag"
    v-bind="tagProps"
    class="uiBtn"
    :class="[`v-${variant}`, `s-${size}`, { block, isLoading: loading }]"
    :aria-busy="loading || undefined"
    @click="onClick"
  >
    <UiSpinner v-if="loading" size="sm" label="Carregando" />
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import UiSpinner from './UiSpinner.vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'destructive'
    size?: 'sm' | 'md' | 'lg'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
    block?: boolean
    /** Se informado, renderiza um `<RouterLink>`. */
    to?: RouteLocationRaw
  }>(),
  { variant: 'primary', size: 'md', type: 'button', to: undefined },
)

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const isInactive = computed(() => props.disabled || props.loading)
const tag = computed(() => (props.to ? RouterLink : 'button'))
const tagProps = computed(() =>
  props.to
    ? { to: props.to, 'aria-disabled': isInactive.value || undefined }
    : { type: props.type, disabled: isInactive.value },
)

function onClick(event: MouseEvent) {
  if (isInactive.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<style scoped>
.uiBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid transparent;
  border-radius: 9999px;
  font-weight: 500;
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color 0.2s ease-out,
    scale 0.2s ease-out,
    opacity 0.2s ease-out;
}
.uiBtn:active:not(:disabled):not([aria-disabled='true']) {
  scale: 0.97;
}
.uiBtn:disabled,
.uiBtn[aria-disabled='true'] {
  opacity: 0.55;
  cursor: not-allowed;
  pointer-events: none;
}
.block {
  display: flex;
  width: 100%;
}
.s-sm {
  height: 1.75rem;
  padding: 0 0.75rem;
  font-size: 0.8125rem;
}
.s-md {
  height: 2.25rem;
  padding: 0 1rem;
  font-size: 0.875rem;
}
.s-lg {
  height: 2.75rem;
  padding: 0 1.5rem;
  font-size: 0.9375rem;
}
@media (max-width: 640px) {
  .s-sm,
  .s-md,
  .s-lg {
    min-height: 2.75rem;
    height: auto;
  }
}
.v-primary {
  background: var(--primary);
  color: var(--primary-foreground);
}
.v-primary:hover {
  background: color-mix(in oklch, var(--primary) 85%, black);
}
.v-secondary {
  background: var(--secondary);
  color: var(--foreground);
  border-color: var(--border);
}
.v-secondary:hover {
  background: var(--muted);
}
.v-ghost {
  background: transparent;
  color: var(--foreground);
}
.v-ghost:hover {
  background: var(--muted);
}
.v-destructive {
  background: color-mix(in oklch, var(--destructive) 12%, transparent);
  color: var(--destructive);
}
.v-destructive:hover {
  background: color-mix(in oklch, var(--destructive) 22%, transparent);
}
</style>
