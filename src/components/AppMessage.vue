<template>
  <div class="messageContainer" role="status">
    <p>{{ msg }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ msg: string }>()
</script>

<style scoped>
.messageContainer {
  max-width: 28rem;
  margin: 0 auto 1.5rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--primary);
  background: color-mix(in oklch, var(--primary) 12%, transparent);
  box-shadow: 0 0 0 1px color-mix(in oklch, var(--primary) 30%, transparent);
  animation: station-in 0.25s ease-out;
}
</style>
