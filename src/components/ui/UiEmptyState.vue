<template>
  <div class="empty" role="status">
    <div v-if="$slots.icon" class="icon" aria-hidden="true"><slot name="icon" /></div>
    <h2 class="title">{{ title }}</h2>
    <p v-if="description" class="desc">{{ description }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 3rem 1rem;
  text-align: center;
}
.icon {
  font-size: 2rem;
  color: var(--muted-foreground);
}
.title {
  font-size: 1.125rem;
}
.desc {
  max-width: 28rem;
  font-size: 0.875rem;
  color: var(--muted-foreground);
}
.actions {
  margin-top: 0.75rem;
}
</style>
