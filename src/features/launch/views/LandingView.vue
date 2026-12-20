<template>
  <div class="landing">
    <header class="top">
      <RouterLink to="/inicio" class="brand">{{ APP_NAME }}</RouterLink>
      <nav aria-label="Principal">
        <a href="#como-funciona">Como funciona</a>
        <a href="#precos">Preços</a>
        <a href="#faq">FAQ</a>
        <RouterLink :to="LOGIN_PATH">Entrar</RouterLink>
      </nav>
    </header>

    <section class="hero" aria-labelledby="hero-title">
      <span class="eyebrow">Para hamburguerias e delivery</span>
      <h1 id="hero-title">Seu cardápio digital e seus pedidos num só lugar</h1>
      <p class="lead">
        Crie sua loja online em minutos, receba pedidos com Pix e acompanhe tudo em tempo real. Sem
        comissão por pedido.
      </p>
      <div class="cta">
        <UiButton
          size="lg"
          :to="ONBOARDING_PATH"
          @click="track('cta_create_store', { place: 'hero' })"
          >Criar minha loja</UiButton
        >
        <UiButton size="lg" variant="secondary" to="/burguer-station">Ver loja demo</UiButton>
      </div>
      <p class="note">Teste grátis, sem cartão de crédito.</p>
    </section>

    <section class="block" aria-labelledby="ben-title">
      <h2 id="ben-title">Tudo o que sua loja precisa</h2>
      <ul class="grid">
        <li v-for="b in benefits" :key="b.title" class="card">
          <h3>{{ b.title }}</h3>
          <p>{{ b.text }}</p>
        </li>
      </ul>
    </section>

    <section id="como-funciona" class="block" aria-labelledby="how-title">
      <h2 id="how-title">Como funciona</h2>
      <ol class="grid steps">
        <li v-for="(s, i) in steps" :key="s.title" class="card">
          <span class="num" aria-hidden="true">{{ i + 1 }}</span>
          <h3>{{ s.title }}</h3>
          <p>{{ s.text }}</p>
        </li>
      </ol>
    </section>

    <section id="precos" class="block" aria-labelledby="price-title">
      <h2 id="price-title">Preços simples</h2>
      <ul v-if="plans.length" class="grid">
        <li v-for="p in plans" :key="p.id" class="card" :class="{ hl: p.highlighted }">
          <h3>{{ p.name }}</h3>
          <p class="price">{{ formatBRL(p.priceCents) }}<small>/mês</small></p>
          <p v-if="p.description">{{ p.description }}</p>
        </li>
      </ul>
      <p v-else>Planos a partir de um teste gratuito de 14 dias.</p>
      <UiButton variant="secondary" to="/planos">Comparar planos</UiButton>
    </section>

    <section id="faq" class="block" aria-labelledby="faq-title">
      <h2 id="faq-title">Perguntas frequentes</h2>
      <details v-for="f in faq" :key="f.q" class="faq">
        <summary>{{ f.q }}</summary>
        <p>{{ f.a }}</p>
      </details>
    </section>

    <section class="block final">
      <h2>Pronto para vender mais?</h2>
      <UiButton
        size="lg"
        :to="ONBOARDING_PATH"
        @click="track('cta_create_store', { place: 'footer' })"
        >Criar minha loja</UiButton
      >
    </section>

    <footer class="foot">
      <nav aria-label="Legal">
        <RouterLink to="/termos">Termos de uso</RouterLink>
        <RouterLink to="/privacidade">Privacidade</RouterLink>
        <RouterLink to="/cookies">Cookies</RouterLink>
        <RouterLink to="/privacidade/meus-dados">Meus dados</RouterLink>
      </nav>
      <p>{{ APP_NAME }} &copy; {{ new Date().getFullYear() }}</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { UiButton } from '@/components/ui'
import { APP_NAME } from '@/config'
import { services } from '@/services/container'
import type { Plan } from '@/domain'
import { formatBRL } from '@/utils/format'
import { useHead } from '../composables/useHead'
import { LOGIN_PATH, ONBOARDING_PATH } from '../constants'

useHead({
  title: 'Cardápio digital e pedidos para hamburguerias',
  description:
    'Crie sua loja online, receba pedidos com Pix e acompanhe a cozinha em tempo real. Teste grátis por 14 dias.',
  canonical: '/inicio',
})

const benefits = [
  {
    title: 'Cardápio online',
    text: 'Categorias, adicionais e fotos; atualize em segundos, de qualquer lugar.',
  },
  { title: 'Pedidos em tempo real', text: 'Painel da cozinha com status e avisos a cada mudança.' },
  {
    title: 'Pix e entrega',
    text: 'Cobrança por Pix, zonas de entrega com taxa e prazo por bairro.',
  },
  { title: 'Cupons e relatórios', text: 'Promoções e métricas de vendas para decidir com dados.' },
  { title: 'Sua marca', text: 'Link próprio, cores e logo da sua hamburgueria.' },
  { title: 'Seguro e LGPD', text: 'Dados isolados por loja e controle de consentimento.' },
]
const steps = [
  { title: 'Crie sua loja', text: 'Informe nome, endereço e horário. Leva poucos minutos.' },
  { title: 'Monte o cardápio', text: 'Cadastre produtos, preços e adicionais.' },
  { title: 'Receba pedidos', text: 'Compartilhe o link e acompanhe tudo no painel.' },
]
const faq = [
  {
    q: 'Preciso pagar para começar?',
    a: 'Não. Há um período de teste gratuito, sem cartão de crédito.',
  },
  { q: 'Cobram comissão por pedido?', a: 'Não. Você paga apenas o plano mensal escolhido.' },
  { q: 'Como meus clientes pagam?', a: 'Por Pix e na entrega. Outros meios chegam em breve.' },
  { q: 'Posso cancelar quando quiser?', a: 'Sim, a qualquer momento, sem multa.' },
  {
    q: 'Meus dados estão seguros?',
    a: 'Seguimos a LGPD: você pode exportar e excluir seus dados quando quiser.',
  },
]

const plans = ref<Plan[]>([])
onMounted(async () => {
  try {
    plans.value = (await services.billing.listPlans()).filter((p) => p.active).slice(0, 3)
  } catch {
    plans.value = []
  }
})

function track(event: string, props: Record<string, string>) {
  services.analytics.track(event, props)
}
</script>

<style scoped>
.landing {
  width: 100%;
  max-width: 64rem;
  margin: 0 auto;
  padding: 0 1.25rem;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1rem 0;
}
.top nav,
.foot nav {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  font-size: 0.875rem;
}
.brand {
  font-family: var(--font-heading);
  font-weight: 600;
  text-decoration: none;
}
a {
  color: inherit;
}
.hero {
  padding: 4rem 0 3rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}
.hero h1 {
  font-size: clamp(2rem, 5vw, 3.25rem);
  line-height: 1.1;
  max-width: 22ch;
}
.lead {
  max-width: 40rem;
  color: var(--muted-foreground);
  font-size: 1.125rem;
}
.cta {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: center;
}
.note {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.block {
  padding: 2.5rem 0;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.block h2 {
  font-size: 1.5rem;
}
.grid {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
}
.card {
  padding: 1.25rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
}
.card h3 {
  margin-bottom: 0.375rem;
  font-size: 1.0625rem;
}
.card p {
  color: var(--muted-foreground);
  font-size: 0.9375rem;
}
.hl {
  border-color: var(--primary);
}
.price {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--foreground) !important;
}
.price small {
  font-size: 0.875rem;
  color: var(--muted-foreground);
}
.num {
  display: inline-grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  background: var(--primary);
  color: var(--primary-foreground);
  font-weight: 600;
  margin-bottom: 0.5rem;
}
.faq {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.75rem 1rem;
}
.faq summary {
  cursor: pointer;
  font-weight: 500;
}
.faq p {
  margin-top: 0.5rem;
  color: var(--muted-foreground);
}
.final {
  align-items: center;
  text-align: center;
}
.foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 0;
  border-top: 1px solid var(--border);
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}
</style>
