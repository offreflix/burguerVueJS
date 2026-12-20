<template>
  <form class="pf" novalidate @submit.prevent="submit">
    <img v-if="product.image" :src="product.image" :alt="product.name" class="photo" />
    <p v-if="product.description" class="desc">{{ product.description }}</p>

    <fieldset v-for="g in product.optionGroups" :key="g.id" class="group">
      <legend>
        {{ g.name }}
        <span class="rule">{{ rule(g) }}</span>
      </legend>
      <label v-for="o in g.options" :key="o.id" class="opt" :class="{ off: !o.available }">
        <input
          v-if="g.max === 1"
          type="radio"
          :name="`g-${g.id}`"
          :value="o.id"
          :checked="selection[g.id]?.includes(o.id)"
          :disabled="!o.available"
          @change="selection[g.id] = [o.id]"
        />
        <input
          v-else
          type="checkbox"
          :checked="selection[g.id]?.includes(o.id)"
          :disabled="!o.available || (!selection[g.id]?.includes(o.id) && full(g))"
          @change="toggle(g.id, o.id, ($event.target as HTMLInputElement).checked)"
        />
        <span class="oname">{{ o.name }}{{ o.available ? '' : ' (indisponível)' }}</span>
        <span v-if="o.priceCents" class="oprice">+ {{ formatBRL(o.priceCents) }}</span>
      </label>
      <p v-if="showErrors && errors[g.id]" class="err" role="alert">{{ errors[g.id] }}</p>
    </fieldset>

    <div class="field">
      <label :for="notesId">Observações</label>
      <textarea
        :id="notesId"
        v-model="notes"
        class="control notes"
        rows="2"
        maxlength="200"
        placeholder="Ex.: sem cebola"
      />
    </div>

    <div class="bar">
      <div class="qty" role="group" aria-label="Quantidade">
        <button type="button" aria-label="Diminuir" :disabled="quantity <= 1" @click="quantity--">
          −
        </button>
        <output aria-live="polite">{{ quantity }}</output>
        <button type="button" aria-label="Aumentar" :disabled="quantity >= 99" @click="quantity++">
          +
        </button>
      </div>
      <UiButton type="submit" size="lg" :disabled="!product.available" class="grow">
        {{ product.available ? `Adicionar · ${formatBRL(total)}` : 'Indisponível' }}
      </UiButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import { UiButton } from '@/components/ui'
import type { CartItem, OptionGroup, Product } from '@/domain'
import { itemTotal } from '@/domain'
import { formatBRL } from '@/utils/format'
import { buildOptions, initialSelection, validateSelection, type Selection } from '../lib/options'

const props = defineProps<{ product: Product }>()
const emit = defineEmits<{ add: [item: Omit<CartItem, 'id'>] }>()

const notesId = useId()
const selection = reactive<Selection>(initialSelection(props.product))
const quantity = ref(1)
const notes = ref('')
const showErrors = ref(false)

const errors = computed(() => validateSelection(props.product, selection))
const options = computed(() => buildOptions(props.product, selection))
const total = computed(() =>
  itemTotal({
    unitPriceCents: props.product.priceCents,
    quantity: quantity.value,
    options: options.value,
  }),
)

const full = (g: OptionGroup) => (selection[g.id] ?? []).length >= g.max
const rule = (g: OptionGroup) =>
  g.min >= 1
    ? g.max === 1
      ? 'Obrigatório'
      : `Escolha de ${g.min} a ${g.max}`
    : `Opcional · até ${g.max}`

function toggle(groupId: string, optionId: string, on: boolean) {
  const cur = selection[groupId] ?? []
  selection[groupId] = on ? [...cur, optionId] : cur.filter((x) => x !== optionId)
}

function submit() {
  if (!props.product.available) return
  showErrors.value = true
  if (Object.keys(errors.value).length) return
  emit('add', {
    productId: props.product.id,
    name: props.product.name,
    unitPriceCents: props.product.priceCents,
    quantity: quantity.value,
    options: options.value,
    notes: notes.value.trim() || undefined,
  })
}
</script>

<style scoped>
.pf {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.photo {
  width: 100%;
  max-height: 14rem;
  object-fit: cover;
  border-radius: var(--radius);
}
.desc {
  color: var(--muted-foreground);
  font-size: 0.9375rem;
}
.group {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.5rem 0.875rem 0.75rem;
}
legend {
  padding: 0 0.375rem;
  font-weight: 600;
}
.rule {
  margin-left: 0.5rem;
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--muted-foreground);
}
.opt {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.5rem;
  cursor: pointer;
}
.opt.off {
  opacity: 0.5;
  cursor: not-allowed;
}
.oname {
  flex: 1;
}
.oprice {
  font-size: 0.875rem;
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
  font-size: 0.8125rem;
}
.notes {
  height: auto;
  padding: 0.5rem 0.875rem;
  resize: vertical;
}
.bar {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}
.grow {
  flex: 1;
}
.qty {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 9999px;
}
.qty button {
  width: 2.5rem;
  height: 2.75rem;
  border: 0;
  background: transparent;
  font-size: 1.25rem;
  color: var(--foreground);
}
.qty button:disabled {
  opacity: 0.4;
}
.qty output {
  min-width: 1.75rem;
  text-align: center;
  font-weight: 600;
}
</style>
