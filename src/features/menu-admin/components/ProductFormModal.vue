<template>
  <UiModal
    :model-value="modelValue"
    :title="product ? 'Editar produto' : 'Novo produto'"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <form id="productForm" class="form" novalidate @submit.prevent="submit">
      <div class="cols">
        <div class="main">
          <UiField label="Nome" :error="errors.name" required>
            <template #default="{ id, describedBy, invalid }">
              <input
                :id="id"
                v-model="draft.name"
                class="control"
                maxlength="80"
                :aria-invalid="invalid || undefined"
                :aria-describedby="describedBy"
              />
            </template>
          </UiField>
          <UiField label="Descrição">
            <template #default="{ id }">
              <textarea
                :id="id"
                v-model="draft.description"
                class="control"
                rows="3"
                maxlength="300"
              />
            </template>
          </UiField>
          <div class="two">
            <UiField label="Preço base" :error="errors.priceCents" required>
              <template #default="{ id, describedBy, invalid }">
                <MoneyInput
                  :id="id"
                  v-model="draft.priceCents"
                  :invalid="invalid"
                  :described-by="describedBy"
                />
              </template>
            </UiField>
            <UiField label="Categoria" :error="errors.categoryId" required>
              <template #default="{ id, describedBy, invalid }">
                <select
                  :id="id"
                  v-model="draft.categoryId"
                  class="control"
                  :aria-invalid="invalid || undefined"
                  :aria-describedby="describedBy"
                >
                  <option value="" disabled>Selecione…</option>
                  <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </template>
            </UiField>
          </div>
          <div class="photoField">
            <span id="photoLbl" class="lbl">Foto</span>
            <div class="photoRow" role="group" aria-labelledby="photoLbl">
              <img
                v-if="draft.image"
                :src="draft.image"
                alt="Foto atual do produto"
                class="thumb"
              />
              <input
                ref="file"
                type="file"
                accept="image/*"
                class="control"
                aria-label="Enviar foto do produto"
                :disabled="uploading"
                @change="onFile"
              />
              <UiButton
                v-if="draft.image"
                variant="ghost"
                size="sm"
                @click="draft.image = undefined"
                >Remover foto</UiButton
              >
            </div>
            <p v-if="uploading" class="hint" role="status">Processando imagem…</p>
            <p v-if="uploadError" class="err" role="alert">{{ uploadError }}</p>
          </div>
          <div class="checks">
            <label><input v-model="draft.available" type="checkbox" /> Disponível</label>
            <label><input v-model="draft.featured" type="checkbox" /> Destaque</label>
            <label><input v-model="draft.bestSeller" type="checkbox" /> Mais vendido</label>
            <label
              ><input v-model="draft.builder" type="checkbox" @change="onBuilder" /> Montador de
              burger (configurável)</label
            >
          </div>
          <h3 class="sub">Opções e adicionais</h3>
          <OptionGroupsEditor v-model="draft.optionGroups" :errors="errors" />
        </div>
        <aside class="side">
          <h3 class="sub">Pré-visualização</h3>
          <ProductPreview :product="draft" />
        </aside>
      </div>
      <p v-if="saveError" class="err" role="alert">{{ saveError }}</p>
    </form>
    <template #footer>
      <UiButton variant="ghost" @click="emit('update:modelValue', false)">Cancelar</UiButton>
      <UiButton type="submit" form="productForm" :loading="saving">Salvar</UiButton>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { UiButton, UiField, UiModal } from '@/components/ui'
import type { Category, Product } from '@/domain'
import { services } from '@/services/container'
import { useSessionStore } from '@/stores/session'
import { errorMessage } from '@/utils/errors'
import {
  builderGroups,
  clone,
  emptyProduct,
  validateProduct,
  type Errors,
  type ProductDraft,
} from '../logic'
import { resizeImage } from '../imageResize'
import { useMenuAdminStore } from '../stores/menuAdmin'
import MoneyInput from './MoneyInput.vue'
import OptionGroupsEditor from './OptionGroupsEditor.vue'
import ProductPreview from './ProductPreview.vue'

const props = defineProps<{
  modelValue: boolean
  product: Product | null
  categories: Category[]
  defaultCategoryId?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean]; saved: [p: Product] }>()

const store = useMenuAdminStore()
const draft = reactive<ProductDraft>(emptyProduct())
const errors = ref<Errors>({})
const saving = ref(false)
const saveError = ref<string | null>(null)
const uploading = ref(false)
const uploadError = ref<string | null>(null)

watch(
  () => [props.modelValue, props.product] as const,
  ([open]) => {
    if (!open) return
    const base = props.product
      ? (clone(props.product) as ProductDraft)
      : emptyProduct(props.defaultCategoryId ?? '', store.products.length + 1)
    Object.keys(draft).forEach((k) => delete (draft as Record<string, unknown>)[k])
    Object.assign(draft, base)
    errors.value = {}
    saveError.value = null
    uploadError.value = null
  },
  { immediate: true },
)

function onBuilder() {
  if (draft.builder && draft.optionGroups.length === 0) draft.optionGroups = builderGroups()
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  if (!f) return
  uploading.value = true
  uploadError.value = null
  try {
    const resized = await resizeImage(f)
    const tenantId = useSessionStore().tenantId ?? ''
    draft.image = await services.menu.uploadImage(tenantId, resized)
  } catch (err) {
    uploadError.value = errorMessage(err)
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function submit() {
  errors.value = validateProduct(draft)
  if (Object.keys(errors.value).length) return
  saving.value = true
  saveError.value = null
  try {
    const saved = await store.saveProduct(clone(draft))
    emit('saved', saved)
    emit('update:modelValue', false)
  } catch (err) {
    saveError.value = errorMessage(err)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.form {
  min-width: 0;
}
.cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}
@media (min-width: 56rem) {
  .cols {
    grid-template-columns: minmax(0, 1fr) 16rem;
  }
}
.main,
.side {
  display: grid;
  gap: 0.75rem;
  align-content: start;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}
.photoRow {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}
.thumb {
  width: 3.5rem;
  height: 3.5rem;
  object-fit: cover;
  border-radius: var(--radius);
}
.lbl {
  font-size: 0.875rem;
  font-weight: 500;
}
.checks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
  font-size: 0.875rem;
}
.sub {
  font-size: 1rem;
}
.hint {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.err {
  font-size: 0.8125rem;
  color: var(--destructive);
}
</style>
