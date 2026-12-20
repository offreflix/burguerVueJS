<template>
  <span class="uiBadge" :class="`t-${tone}`"><slot /></span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }>(), {
  tone: 'neutral',
})
</script>

<style scoped>
.uiBadge {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 1.5rem;
  padding: 0 0.625rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}
.uiBadge::before {
  content: '';
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 9999px;
  background: currentColor;
}
.t-neutral {
  background: var(--muted);
  color: var(--muted-foreground);
}
.t-primary {
  background: color-mix(in oklch, var(--primary) 14%, transparent);
  color: var(--primary);
}
.t-success {
  background: color-mix(in oklch, var(--success) 14%, transparent);
  color: var(--success);
}
.t-warning {
  background: color-mix(in oklch, var(--warning) 14%, transparent);
  color: var(--warning);
}
.t-danger {
  background: color-mix(in oklch, var(--destructive) 14%, transparent);
  color: var(--destructive);
}
</style>
