<template>
  <ul class="lines" aria-label="Itens do carrinho">
    <li v-for="i in items" :key="i.id" class="line">
      <div class="top">
        <div class="desc">
          <strong>{{ i.name }}</strong>
          <span v-if="i.options.length" class="sub">{{
            i.options.map((o) => o.name).join(', ')
          }}</span>
          <span v-if="i.notes" class="sub">Obs.: {{ i.notes }}</span>
        </div>
        <span class="total">{{ formatBRL(itemTotal(i)) }}</span>
      </div>
      <div v-if="editable" class="ctrl">
        <div class="qty" role="group" :aria-label="`Quantidade de ${i.name}`">
          <button
            type="button"
            :aria-label="`Diminuir ${i.name}`"
            @click="cart.setQuantity(i.id, i.quantity - 1)"
          >
            −
          </button>
          <output>{{ i.quantity }}</output>
          <button
            type="button"
            :aria-label="`Aumentar ${i.name}`"
            @click="cart.setQuantity(i.id, i.quantity + 1)"
          >
            +
          </button>
        </div>
        <UiButton
          variant="ghost"
          size="sm"
          :aria-label="`Remover ${i.name}`"
          @click="cart.remove(i.id)"
          >Remover</UiButton
        >
      </div>
      <span v-else class="sub">{{ i.quantity }}x</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { UiButton } from '@/components/ui'
import type { CartItem } from '@/domain'
import { itemTotal } from '@/domain'
import { formatBRL } from '@/utils/format'
import { useStorefrontCartStore } from '../stores/cart'

withDefaults(defineProps<{ items: CartItem[]; editable?: boolean }>(), { editable: true })
const cart = useStorefrontCartStore()
</script>

<style scoped>
.lines {
  list-style: none;
  display: grid;
  gap: 0.75rem;
}
.line {
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border);
  display: grid;
  gap: 0.5rem;
}
.top {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
.desc {
  display: flex;
  flex-direction: column;
}
.sub {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.total {
  font-weight: 600;
  white-space: nowrap;
}
.ctrl {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.qty {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 9999px;
}
.qty button {
  width: 2.25rem;
  height: 2.25rem;
  border: 0;
  background: transparent;
  color: var(--foreground);
  font-size: 1.125rem;
}
.qty output {
  min-width: 1.5rem;
  text-align: center;
  font-weight: 600;
}
</style>
