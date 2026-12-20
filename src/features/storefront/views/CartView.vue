<template>
  <div class="page">
    <h1>Seu carrinho</h1>
    <UiEmptyState
      v-if="cart.isEmpty"
      title="Carrinho vazio"
      description="Adicione itens do cardápio para continuar."
    >
      <UiButton :to="`/${slug}`">Ver cardápio</UiButton>
    </UiEmptyState>
    <template v-else>
      <CartLines :items="cart.items" />
      <TotalsBox :totals="totals" :promotions="cart.appliedPromotions" />
      <p v-if="status && !status.open" class="warn" role="alert">{{ status.reason }}</p>
      <div class="actions">
        <UiButton variant="ghost" @click="confirmClear = true">Limpar carrinho</UiButton>
        <UiButton :to="`/${slug}`" variant="secondary">Adicionar mais</UiButton>
        <UiButton :to="`/${slug}/checkout`" size="lg">Continuar</UiButton>
      </div>
      <UiModal v-model="confirmClear" title="Limpar carrinho?">
        <p>Todos os itens serão removidos.</p>
        <template #footer>
          <UiButton variant="ghost" @click="confirmClear = false">Cancelar</UiButton>
          <UiButton variant="destructive" @click="clear">Limpar</UiButton>
        </template>
      </UiModal>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { UiButton, UiEmptyState, UiModal } from '@/components/ui'
import { computeTotals } from '@/domain'
import CartLines from '../components/CartLines.vue'
import TotalsBox from '../components/TotalsBox.vue'
import { useStoreContext } from '../lib/useStoreContext'

const { slug, status, cart } = useStoreContext()
const confirmClear = ref(false)
const totals = computed(() => computeTotals(cart.items, 0, cart.promoDiscountCents))

function clear() {
  cart.clear()
  confirmClear.value = false
}
</script>

<style scoped>
.page {
  width: 100%;
  max-width: 40rem;
  margin: 0 auto;
  padding: 1.5rem 1rem 4rem;
  display: grid;
  gap: 1rem;
  align-content: start;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
}
.warn {
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  background: color-mix(in oklch, var(--warning) 18%, transparent);
}
</style>
