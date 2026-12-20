<template>
  <div class="page">
    <UiSpinner v-if="loading" />
    <UiEmptyState
      v-else-if="!product"
      title="Produto não encontrado"
      description="Ele pode ter sido removido do cardápio."
    >
      <UiButton :to="`/${slug}`">Ver cardápio</UiButton>
    </UiEmptyState>
    <template v-else>
      <RouterLink :to="`/${slug}`" class="back">← Cardápio</RouterLink>
      <h1>{{ product.name }}</h1>
      <p class="price">{{ formatBRL(product.priceCents) }}</p>
      <ProductForm :product="product" @add="add" />
    </template>
    <p class="sr" role="status" aria-live="polite">{{ announce }}</p>
    <CartBar :slug="slug" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import type { CartItem, Product } from '@/domain'
import { services } from '@/services/container'
import { formatBRL } from '@/utils/format'
import CartBar from '../components/CartBar.vue'
import ProductForm from '../components/ProductForm.vue'
import { useStoreContext } from '../lib/useStoreContext'

const route = useRoute()
const router = useRouter()
const { slug, tenant, cart } = useStoreContext()
const product = ref<Product | null>(null)
const loading = ref(true)
const announce = ref('')

watch(
  [tenant, () => route.params.id],
  async ([t, id]) => {
    if (!t) return
    loading.value = true
    product.value = await services.menu.getProduct(t.id, String(id))
    loading.value = false
    if (product.value) document.title = `${product.value.name} | ${t.name}`
  },
  { immediate: true },
)

function add(item: Omit<CartItem, 'id'>) {
  cart.add(item)
  announce.value = `${item.name} adicionado ao carrinho.`
  void router.push(`/${slug.value}`)
}
</script>

<style scoped>
.page {
  max-width: 40rem;
  width: 100%;
  margin: 0 auto;
  padding: 1rem 1rem 6rem;
  display: grid;
  gap: 0.75rem;
  align-content: start;
}
.back {
  color: var(--primary);
}
.price {
  font-weight: 700;
  font-size: 1.125rem;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
