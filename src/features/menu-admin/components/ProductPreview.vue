<template>
  <article class="preview card" aria-label="Pré-visualização na vitrine">
    <div class="photo" :class="{ empty: !product.image }">
      <img v-if="product.image" :src="product.image" :alt="product.name" />
      <span v-else aria-hidden="true">🍔</span>
    </div>
    <div class="info">
      <div class="badges">
        <UiBadge v-if="product.featured">Destaque</UiBadge>
        <UiBadge v-if="product.bestSeller">Mais vendido</UiBadge>
        <UiBadge v-if="!product.available">Indisponível</UiBadge>
      </div>
      <h3>{{ product.name || 'Nome do produto' }}</h3>
      <p class="desc">{{ product.description || 'A descrição aparece aqui.' }}</p>
      <p class="price">
        <span v-if="product.optionGroups.some((g) => g.min > 0)">a partir de </span>
        <strong>{{ formatBRL(priceFrom(product)) }}</strong>
      </p>
      <ul v-if="product.optionGroups.length" class="groups">
        <li v-for="g in product.optionGroups" :key="g.id">
          <strong>{{ g.name || 'Grupo' }}</strong>
          <span class="muted">
            {{ g.min > 0 ? 'obrigatório' : 'opcional' }} · até {{ g.max }}
          </span>
          <span class="muted">{{
            g.options
              .map((o) => o.name)
              .filter(Boolean)
              .join(', ')
          }}</span>
        </li>
      </ul>
    </div>
  </article>
</template>

<script setup lang="ts">
import { UiBadge } from '@/components/ui'
import type { Product } from '@/domain'
import { formatBRL } from '@/utils/format'
import { priceFrom, type ProductDraft } from '../logic'

defineProps<{ product: ProductDraft | Product }>()
</script>

<style scoped>
.preview {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
}
.photo {
  aspect-ratio: 4 / 3;
  border-radius: var(--radius);
  background: var(--muted);
  overflow: hidden;
  display: grid;
  place-items: center;
  font-size: 2.5rem;
}
.photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.badges {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
}
.desc,
.muted {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.groups {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  display: grid;
  gap: 0.375rem;
  font-size: 0.8125rem;
}
.groups li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
}
</style>
