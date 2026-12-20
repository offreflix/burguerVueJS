<template>
  <li class="card" :class="{ off: !product.available }">
    <button
      type="button"
      class="hit"
      :aria-label="`${product.name}, ${formatBRL(product.priceCents)}${product.available ? '' : ', indisponível'}`"
      :disabled="!product.available"
      @click="emit('open', product)"
    >
      <span class="info">
        <span class="name">{{ product.name }}</span>
        <span v-if="product.description" class="desc">{{ product.description }}</span>
        <span class="price">
          {{ formatBRL(product.priceCents) }}
          <UiBadge v-if="!product.available" tone="neutral">Indisponível</UiBadge>
        </span>
      </span>
      <img
        v-if="product.image"
        :src="product.image"
        alt=""
        class="thumb"
        loading="lazy"
        width="96"
        height="96"
      />
    </button>
  </li>
</template>

<script setup lang="ts">
import { UiBadge } from '@/components/ui'
import type { Product } from '@/domain'
import { formatBRL } from '@/utils/format'

defineProps<{ product: Product }>()
const emit = defineEmits<{ open: [product: Product] }>()
</script>

<style scoped>
.card {
  list-style: none;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.card:hover:not(.off) {
  border-color: var(--ring);
}
.card.off {
  opacity: 0.6;
}
.hit {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem;
  min-height: 5.5rem;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  border-radius: var(--radius);
}
.info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}
.name {
  font-family: var(--font-heading);
  font-weight: 600;
}
.desc {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.price {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  margin-top: 0.25rem;
}
.thumb {
  width: 5.5rem;
  height: 5.5rem;
  flex: none;
  align-self: center;
  object-fit: cover;
  border-radius: 0.75rem;
}
</style>
