<template>
  <span class="spinner" :class="`s-${size}`" role="status">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>
    <span class="srOnly">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg'; label?: string }>(), {
  size: 'md',
  label: 'Carregando…',
})
</script>

<style scoped>
.spinner {
  display: inline-grid;
  place-items: center;
  color: currentColor;
}
.s-sm svg {
  width: 1rem;
  height: 1rem;
}
.s-md svg {
  width: 1.5rem;
  height: 1.5rem;
}
.s-lg svg {
  width: 2.5rem;
  height: 2.5rem;
}
svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 40 60;
  animation: spin 0.8s linear infinite;
}
.srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  svg {
    animation-duration: 2.4s;
  }
}
</style>
