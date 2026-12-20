<template>
  <div class="page">
    <UiSpinner v-if="!tenant && tenantStore.loading" />
    <template v-else-if="tenant">
      <StoreHero :tenant="tenant" />
      <p v-if="status && !status.open" class="closed" role="status">
        {{ status.reason }} Você ainda pode ver o cardápio.
      </p>

      <div class="search field">
        <label for="busca">Buscar no cardápio</label>
        <input
          id="busca"
          v-model="search"
          type="search"
          class="control"
          placeholder="Ex.: bacon, refrigerante"
        />
      </div>

      <nav v-if="sections.length" class="cats" aria-label="Categorias">
        <a v-for="s in sections" :key="s.id" :href="`#cat-${s.id}`" @click.prevent="goTo(s.id)">{{
          s.name
        }}</a>
      </nav>

      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <UiEmptyState
        v-else-if="!sections.length && !loading"
        title="Nada encontrado"
        :description="search ? 'Tente outro termo de busca.' : 'O cardápio ainda está vazio.'"
      />

      <section
        v-for="s in sections"
        :id="`cat-${s.id}`"
        :key="s.id"
        class="cat"
        :aria-labelledby="`h-${s.id}`"
      >
        <h2 :id="`h-${s.id}`">{{ s.name }}</h2>
        <ul class="grid">
          <ProductCard v-for="p in s.products" :key="p.id" :product="p" @open="openProduct" />
        </ul>
      </section>

      <UiModal v-if="selected" v-model="modalOpen" :title="selected.name" @close="selected = null">
        <ProductForm :key="selected.id" :product="selected" @add="addToCart" />
      </UiModal>
      <CartBar :slug="slug" />
      <p class="live sr" role="status" aria-live="polite">{{ announce }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { UiEmptyState, UiModal, UiSpinner } from '@/components/ui'
import type { CartItem, Category, Product } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import CartBar from '../components/CartBar.vue'
import ProductCard from '../components/ProductCard.vue'
import ProductForm from '../components/ProductForm.vue'
import StoreHero from '../components/StoreHero.vue'
import { useStoreContext } from '../lib/useStoreContext'

const { slug, tenant, status, cart, tenantStore } = useStoreContext()

const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const loading = ref(false)
const error = ref('')
const search = ref('')
const selected = ref<Product | null>(null)
const modalOpen = ref(false)
const announce = ref('')

async function load() {
  const t = tenant.value
  if (!t) return
  loading.value = true
  error.value = ''
  try {
    const [c, p] = await Promise.all([
      services.menu.listCategories(t.id),
      services.menu.listProducts(t.id),
    ])
    categories.value = c
    products.value = p
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

let off: (() => void) | undefined
watch(
  tenant,
  (t) => {
    off?.()
    off = undefined
    if (!t) return
    document.title = `${t.name} | Burguer`
    void load()
    off = services.menu.subscribe(t.id, () => void load())
  },
  { immediate: true },
)
onBeforeUnmount(() => off?.())

const sections = computed(() => {
  const q = search.value.trim().toLowerCase()
  return [...categories.value]
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      ...c,
      products: products.value
        .filter(
          (p) =>
            p.categoryId === c.id &&
            (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)),
        )
        .sort((a, b) => a.order - b.order),
    }))
    .filter((c) => c.products.length)
})

function goTo(id: string) {
  const el = document.getElementById(`cat-${id}`)
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function openProduct(p: Product) {
  selected.value = p
  modalOpen.value = true
}

function addToCart(item: Omit<CartItem, 'id'>) {
  cart.add(item)
  announce.value = `${item.name} adicionado ao carrinho.`
  modalOpen.value = false
  selected.value = null
}
</script>

<style scoped>
.page {
  width: 100%;
  max-width: 48rem;
  margin: 0 auto;
  padding: 0 1rem calc(6rem + env(safe-area-inset-bottom));
}
.closed {
  margin: 0.75rem 0;
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  background: color-mix(in oklch, var(--warning) 18%, transparent);
}
.search {
  margin: 1rem 0 0.5rem;
}
.cats {
  position: sticky;
  top: var(--store-head-h, 3.25rem);
  z-index: 10;
  margin: 0 -1rem;
  scrollbar-width: none;
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding: 0.5rem 1rem;
  background: var(--background);
}
.cats a {
  flex: none;
  padding: 0.5rem 1rem;
  border: 1px solid var(--border);
  border-radius: 9999px;
  font-size: 0.875rem;
  white-space: nowrap;
  color: var(--foreground);
  text-decoration: none;
}
.cats a:hover,
.cats a:focus-visible {
  background: var(--muted);
}
.cat {
  scroll-margin-top: 7.5rem;
  margin-top: 1.25rem;
}
.cat h2 {
  font-size: 1.25rem;
  margin-bottom: 0.625rem;
}
.grid {
  display: grid;
  gap: 0.75rem;
  padding: 0;
}
@media (min-width: 40rem) {
  .grid {
    grid-template-columns: 1fr 1fr;
  }
}
.err {
  color: var(--destructive);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
