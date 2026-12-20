<template>
  <div class="home">
    <section class="hero">
      <span class="eyebrow">{{ APP_TAGLINE }}</span>
      <h1>{{ APP_NAME }}</h1>
      <p>
        Cardápio, pedidos, cozinha e entrega para a sua hamburgueria. Veja a loja demo funcionando
        ou entre no painel com uma conta de demonstração.
      </p>
      <div class="actions">
        <UiButton :to="`/${DEMO_SLUG}`" size="lg">Ver loja demo</UiButton>
        <UiButton to="/inicio" variant="secondary" size="lg">Conhecer o produto</UiButton>
        <UiButton to="/planos" variant="secondary" size="lg">Planos</UiButton>
        <UiButton to="/login" variant="secondary" size="lg">Entrar</UiButton>
      </div>
    </section>

    <section aria-labelledby="destaques">
      <h2 id="destaques">Destaques do cardápio{{ tenant ? ` — ${tenant.name}` : '' }}</h2>
      <UiSpinner v-if="loading" />
      <p v-else-if="error" class="err" role="alert">{{ error }}</p>
      <UiEmptyState
        v-else-if="!highlights.length"
        title="Sem destaques"
        description="O cardápio da loja demo está vazio."
      />
      <ul v-else class="grid">
        <li v-for="p in highlights" :key="p.id" class="card">
          <router-link :to="`/${DEMO_SLUG}/produto/${p.id}`" class="hit">
            <img v-if="p.image" :src="p.image" alt="" loading="lazy" width="96" height="96" />
            <span class="name">{{ p.name }}</span>
            <span v-if="p.description" class="desc">{{ p.description }}</span>
            <span class="price">
              {{ formatBRL(p.priceCents) }}
              <UiBadge v-if="p.builder" tone="neutral">Monte o seu</UiBadge>
            </span>
          </router-link>
        </li>
      </ul>
      <p v-if="builder" class="builderCta">
        <UiButton :to="`/${DEMO_SLUG}/produto/${builder.id}`" variant="secondary">
          Monte seu burger
        </UiButton>
      </p>
    </section>

    <section class="demo card" aria-labelledby="demo-title">
      <h2 id="demo-title">Entrar como demo</h2>
      <p>Dados no seu navegador. Escolha um perfil para explorar:</p>
      <p v-if="signInError" class="err" role="alert">{{ signInError }}</p>
      <ul>
        <li v-for="a in DEMO_ACCOUNTS" :key="a.email">
          <span>{{ a.label }}</span>
          <UiButton
            size="sm"
            variant="secondary"
            :loading="busy === a.email"
            :aria-label="`Entrar como demo: ${a.label}`"
            @click="enter(a.email, a.role)"
          >
            Entrar como demo
          </UiButton>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import type { Product, Role, Tenant } from '@/domain'
import { APP_NAME, APP_TAGLINE } from '@/config'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, homeForRole } from '@/features/auth/lib'
import { useAuthAccountStore } from '@/features/auth/stores/authAccount'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatBRL } from '@/utils/format'

const DEMO_SLUG = 'burguer-station'
const router = useRouter()
const account = useAuthAccountStore()

const tenant = ref<Tenant | null>(null)
const products = ref<Product[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const busy = ref<string | null>(null)
const signInError = ref<string | null>(null)

const highlights = computed(() => {
  const featured = products.value.filter((p) => p.featured || p.bestSeller)
  return (featured.length ? featured : products.value).slice(0, 6)
})
const builder = computed(() => products.value.find((p) => p.builder) ?? null)

onMounted(async () => {
  try {
    tenant.value = await services.tenants.getBySlug(DEMO_SLUG)
    if (tenant.value) {
      products.value = await services.menu.listProducts(tenant.value.id, { onlyAvailable: true })
    }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})

async function enter(email: string, role: Role) {
  signInError.value = null
  busy.value = email
  try {
    await account.signIn(email, DEMO_PASSWORD)
    await router.push(homeForRole(role) === '/' ? `/${DEMO_SLUG}` : homeForRole(role))
  } catch (e) {
    signInError.value = errorMessage(e)
  } finally {
    busy.value = null
  }
}
</script>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
  max-width: 72rem;
  margin: 0 auto;
  padding: 3rem 1.5rem;
}
.hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}
.hero h1 {
  margin: 0;
  text-align: left;
  font-size: clamp(2.25rem, 1.4rem + 3.4vw, 3.75rem);
}
.hero p {
  max-width: 36rem;
  color: var(--muted-foreground);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
  padding: 0;
  list-style: none;
}
.hit {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 1rem;
  color: inherit;
  text-decoration: none;
}
.desc {
  font-size: 0.875rem;
  color: var(--muted-foreground);
}
.price {
  font-weight: 600;
}
.builderCta {
  margin-top: 1rem;
}
.demo ul {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
.demo li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.err {
  color: var(--destructive);
}
</style>
