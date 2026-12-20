<template>
  <section class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Painel</span>
      <h1>Cardápio</h1>
      <p>Gerencie categorias, produtos, fotos, opções e adicionais da sua loja.</p>
    </header>

    <div class="toolbar">
      <div class="filters" role="search">
        <label class="sr" for="menuSearch">Buscar produto</label>
        <input
          id="menuSearch"
          v-model="filter.search"
          class="control"
          type="search"
          placeholder="Buscar produto…"
        />
        <label class="sr" for="menuCat">Filtrar por categoria</label>
        <select id="menuCat" v-model="filter.categoryId" class="control">
          <option value="">Todas as categorias</option>
          <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <label class="sr" for="menuAvail">Filtrar por disponibilidade</label>
        <select id="menuAvail" v-model="filter.availability" class="control">
          <option value="all">Todos</option>
          <option value="available">Disponíveis</option>
          <option value="unavailable">Indisponíveis</option>
        </select>
      </div>
      <div class="btns">
        <UiButton variant="secondary" @click="catsOpen = true">Categorias</UiButton>
        <UiButton :disabled="!store.categories.length" @click="openProduct(null)"
          >Novo produto</UiButton
        >
      </div>
    </div>

    <p v-if="actionError" class="err" role="alert">{{ actionError }}</p>

    <div v-if="store.loading" class="state"><UiSpinner label="Carregando cardápio" /></div>
    <UiEmptyState
      v-else-if="store.error"
      title="Não foi possível carregar o cardápio"
      :description="store.error"
    >
      <UiButton @click="store.load()">Tentar novamente</UiButton>
    </UiEmptyState>
    <UiEmptyState
      v-else-if="!store.categories.length"
      title="Cardápio vazio"
      description="Crie sua primeira categoria para começar."
    >
      <UiButton @click="catsOpen = true">Criar categoria</UiButton>
    </UiEmptyState>
    <template v-else>
      <UiEmptyState
        v-if="!sections.length"
        title="Nenhum produto encontrado"
        description="Ajuste a busca ou os filtros, ou crie um produto."
      />
      <section
        v-for="s in sections"
        :key="s.category.id"
        class="cat"
        :aria-labelledby="`cat-${s.category.id}`"
      >
        <h2 :id="`cat-${s.category.id}`" class="catTitle">
          {{ s.category.name }}
          <UiBadge v-if="!s.category.active">Inativa</UiBadge>
          <UiBadge v-if="s.category.hours"
            >{{ s.category.hours.from }}–{{ s.category.hours.to }}</UiBadge
          >
          <UiButton variant="ghost" size="sm" @click="openProduct(null, s.category.id)"
            >+ Produto</UiButton
          >
        </h2>
        <p v-if="!s.products.length" class="muted">Sem produtos nesta categoria.</p>
        <ul class="products">
          <li
            v-for="(p, i) in s.products"
            :key="p.id"
            class="prod card"
            :class="{ off: !p.available }"
          >
            <div class="thumbBox">
              <img v-if="p.image" :src="p.image" :alt="`Foto de ${p.name}`" class="thumb" />
              <span v-else class="thumb ph" aria-hidden="true">🍔</span>
            </div>
            <div class="pinfo">
              <strong>{{ p.name }}</strong>
              <span class="muted"
                >{{ formatBRL(p.priceCents) }} · {{ p.optionGroups.length }} grupo(s) de
                opções</span
              >
              <span class="badges">
                <UiBadge v-if="p.featured">Destaque</UiBadge>
                <UiBadge v-if="p.bestSeller">Mais vendido</UiBadge>
                <UiBadge v-if="p.builder">Montador</UiBadge>
              </span>
            </div>
            <div class="pactions">
              <label class="switch">
                <input
                  type="checkbox"
                  role="switch"
                  :checked="p.available"
                  :aria-label="`${p.name} disponível`"
                  @change="toggle(p)"
                />
                {{ p.available ? 'Disponível' : 'Indisponível' }}
              </label>
              <UiButton
                variant="ghost"
                size="sm"
                :disabled="!canMove(s.category.id)"
                :aria-label="`Subir ${p.name}`"
                @click="move(p, -1, i === 0)"
                >↑</UiButton
              >
              <UiButton
                variant="ghost"
                size="sm"
                :disabled="!canMove(s.category.id)"
                :aria-label="`Descer ${p.name}`"
                @click="move(p, 1, i === s.products.length - 1)"
                >↓</UiButton
              >
              <UiButton
                variant="secondary"
                size="sm"
                :aria-label="`Pré-visualizar ${p.name}`"
                @click="preview = p"
                >Ver</UiButton
              >
              <UiButton
                variant="secondary"
                size="sm"
                :aria-label="`Editar ${p.name}`"
                @click="openProduct(p)"
                >Editar</UiButton
              >
              <UiButton
                variant="ghost"
                size="sm"
                :aria-label="`Duplicar ${p.name}`"
                @click="act(() => store.duplicate(p))"
                >Duplicar</UiButton
              >
              <UiButton
                variant="destructive"
                size="sm"
                :aria-label="`Excluir ${p.name}`"
                @click="act(() => store.removeProduct(p))"
                >Excluir</UiButton
              >
            </div>
          </li>
        </ul>
      </section>
    </template>

    <div v-if="store.lastDeleted" class="undo" role="status">
      <span
        >{{ store.lastDeleted.kind === 'product' ? 'Produto' : 'Categoria' }} "{{
          store.lastDeleted.item.name
        }}" excluído.</span
      >
      <UiButton size="sm" @click="act(() => store.undoDelete())">Desfazer</UiButton>
      <UiButton size="sm" variant="ghost" aria-label="Dispensar aviso" @click="store.clearDeleted()"
        >✕</UiButton
      >
    </div>

    <ProductFormModal
      v-model="formOpen"
      :product="editing"
      :categories="store.categories"
      :default-category-id="defaultCat"
    />
    <CategoryManagerModal v-model="catsOpen" />
    <UiModal
      :model-value="!!preview"
      title="Como aparece na vitrine"
      @update:model-value="preview = null"
    >
      <ProductPreview v-if="preview" :product="preview" />
    </UiModal>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { UiBadge, UiButton, UiEmptyState, UiModal, UiSpinner } from '@/components/ui'
import type { Product } from '@/domain'
import { errorMessage } from '@/utils/errors'
import { formatBRL } from '@/utils/format'
import CategoryManagerModal from './components/CategoryManagerModal.vue'
import ProductFormModal from './components/ProductFormModal.vue'
import ProductPreview from './components/ProductPreview.vue'
import { filterProducts, type AdminFilter } from './logic'
import { useMenuAdminStore } from './stores/menuAdmin'

const store = useMenuAdminStore()
const filter = reactive<AdminFilter>({ search: '', categoryId: '', availability: 'all' })
const formOpen = ref(false)
const catsOpen = ref(false)
const editing = ref<Product | null>(null)
const defaultCat = ref<string | undefined>()
const preview = ref<Product | null>(null)
const actionError = ref<string | null>(null)

const filtered = computed(() => filterProducts(store.products, filter))
const filtering = computed(() => !!filter.search.trim() || filter.availability !== 'all')
const sections = computed(() =>
  store.categories
    .filter((c) => !filter.categoryId || c.id === filter.categoryId)
    .map((category) => ({
      category,
      products: filtered.value.filter((p) => p.categoryId === category.id),
    }))
    .filter((s) => !filtering.value || s.products.length > 0),
)

// Reordenar só faz sentido com a lista completa da categoria visível.
const canMove = (categoryId: string) =>
  !filtering.value && (store.productsByCategory.get(categoryId)?.length ?? 0) > 1

function openProduct(p: Product | null, categoryId?: string) {
  editing.value = p
  defaultCat.value = categoryId ?? (filter.categoryId || store.categories[0]?.id)
  formOpen.value = true
}

async function act(fn: () => Promise<unknown>) {
  actionError.value = null
  try {
    await fn()
  } catch (e) {
    actionError.value = errorMessage(e)
  }
}

const toggle = (p: Product) => act(() => store.toggleAvailability(p))
const move = (p: Product, d: -1 | 1, edge: boolean) =>
  edge ? undefined : act(() => store.moveProduct(p, d))

onMounted(() => void store.load())
onBeforeUnmount(() => store.dispose())
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}
.filters,
.btns {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.state {
  display: grid;
  place-items: center;
  padding: 3rem;
}
.cat {
  margin-bottom: 1.5rem;
}
.catTitle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.125rem;
  margin-bottom: 0.5rem;
}
.products {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}
.prod {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  padding: 0.625rem;
}
.prod.off {
  opacity: 0.7;
}
.thumb {
  width: 3.5rem;
  height: 3.5rem;
  object-fit: cover;
  border-radius: var(--radius);
  background: var(--muted);
  display: grid;
  place-items: center;
}
.pinfo {
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}
.badges {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
}
.pactions {
  grid-column: 1 / -1;
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
  align-items: center;
}
.switch {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.8125rem;
  margin-right: 0.5rem;
}
.muted {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}
.err {
  color: var(--destructive);
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}
.undo {
  position: fixed;
  left: 50%;
  bottom: 1rem;
  translate: -50% 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 9999px;
  background: var(--foreground);
  color: var(--background);
  font-size: 0.875rem;
  z-index: 50;
}
@media (min-width: 48rem) {
  .prod {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .pactions {
    grid-column: auto;
    justify-content: flex-end;
  }
}
</style>
