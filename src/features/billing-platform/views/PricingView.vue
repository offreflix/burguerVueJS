<template>
  <main id="main" class="bp-page">
    <header class="head">
      <span class="bp-eyebrow">Planos</span>
      <h1>Preços simples, sem surpresa</h1>
      <p class="bp-muted">
        Comece grátis e evolua quando sua loja crescer. {{ TRIAL_DAYS }} dias de teste em qualquer
        plano pago, sem cartão.
      </p>
      <IntervalToggle v-model="interval" />
    </header>

    <UiSpinner v-if="loading" label="Carregando planos" />
    <p v-else-if="error" class="bp-error" role="alert">{{ error }}</p>
    <div v-else class="bp-grid plans">
      <PlanCard v-for="p in data" :key="p.id" :plan="p" :interval="interval">
        <UiButton
          :to="{ path: '/login', query: { redirect: '/admin/billing', plan: p.id, interval } }"
          :variant="p.highlighted ? 'primary' : 'secondary'"
          block
        >
          {{ p.priceCents === 0 ? 'Começar grátis' : `Testar ${TRIAL_DAYS} dias grátis` }}
        </UiButton>
      </PlanCard>
    </div>

    <section aria-labelledby="faq" class="bp-card">
      <h2 id="faq">Perguntas frequentes</h2>
      <details v-for="q in faq" :key="q.q">
        <summary>{{ q.q }}</summary>
        <p class="bp-muted">{{ q.a }}</p>
      </details>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { BillingInterval } from '@/domain'
import { UiButton, UiSpinner } from '@/components/ui'
import { useAsync } from '@/composables/useAsync'
import { services } from '@/services/container'
import IntervalToggle from '../components/IntervalToggle.vue'
import PlanCard from '../components/PlanCard.vue'
import { TRIAL_DAYS } from '../lib/plans'
import '../styles.css'

const interval = ref<BillingInterval>('month')
const { data, loading, error } = useAsync(() => services.billing.listPlans())

const faq = [
  { q: 'Preciso de cartão para testar?', a: 'Não. O teste de 14 dias não exige cartão.' },
  { q: 'Posso trocar de plano depois?', a: 'Sim, a qualquer momento em Admin > Assinatura.' },
  { q: 'Como funciona o plano anual?', a: 'Você paga 12 meses com 20% de desconto.' },
  { q: 'E se eu cancelar?', a: 'Você mantém o acesso até o fim do período já pago.' },
]
</script>

<style scoped>
.head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  text-align: center;
}
.plans {
  align-items: stretch;
}
details {
  border-top: 1px solid var(--border);
  padding: 0.5rem 0;
}
summary {
  cursor: pointer;
  font-weight: 500;
}
</style>
