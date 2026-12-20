<template>
  <div v-if="!cart.isEmpty" class="bar">
    <RouterLink :to="`/${slug}/carrinho`" class="btn">
      <span class="badge" aria-hidden="true">{{ cart.count }}</span>
      <span
        >Ver carrinho<span class="sr"> ({{ cart.count }} itens)</span></span
      >
      <strong>{{ formatBRL(cart.subtotalCents) }}</strong>
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { formatBRL } from '@/utils/format'
import { useStorefrontCartStore } from '../stores/cart'

defineProps<{ slug: string }>()
const cart = useStorefrontCartStore()
</script>

<style scoped>
.bar {
  position: fixed;
  inset: auto 0 0 0;
  z-index: 30;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  pointer-events: none;
}
.btn {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  max-width: 40rem;
  margin: 0 auto;
  padding: 0.75rem 1.25rem;
  border-radius: 9999px;
  background: var(--primary);
  color: var(--primary-foreground);
  text-decoration: none;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
}
.badge {
  display: grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  background: var(--primary-foreground);
  color: var(--primary);
  font-size: 0.8125rem;
  font-weight: 700;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
