<template>
  <div class="messageRegion" role="status" aria-live="polite" aria-atomic="true">
    <div v-if="msg" class="messageContainer">
      <p>{{ msg }}</p>
      <button
        v-if="dismissible"
        type="button"
        class="closeBtn"
        aria-label="Fechar mensagem"
        @click="emit('close')"
      >
        &times;
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ msg: string; dismissible?: boolean }>(), { dismissible: false })
const emit = defineEmits<{ close: [] }>()
</script>

<style scoped>
.messageContainer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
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

.closeBtn {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.25rem;
  line-height: 1;
  padding: 0 0.25rem;
  border-radius: 0.375rem;
}
</style>
