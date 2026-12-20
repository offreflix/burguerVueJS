<template>
  <div class="page">
    <h1>Finalizar pedido</h1>
    <UiEmptyState
      v-if="cart.isEmpty && !submitting"
      title="Carrinho vazio"
      description="Adicione itens para finalizar."
    >
      <UiButton :to="`/${slug}`">Ver cardápio</UiButton>
    </UiEmptyState>
    <template v-else-if="tenant">
      <ol class="steps" aria-label="Etapas">
        <li
          v-for="(s, n) in steps"
          :key="s"
          :aria-current="n === step ? 'step' : undefined"
          :class="{ done: n < step, now: n === step }"
        >
          {{ n + 1 }}. {{ s }}
        </li>
      </ol>

      <p v-if="status && !status.open" class="warn" role="alert">
        {{ status.reason }} Não é possível finalizar agora.
      </p>
      <p v-if="blockers.length" class="warn" role="alert">
        Itens indisponíveis: {{ blockers.join(', ') }}. Remova-os do carrinho.
      </p>
      <p v-if="submitError" class="warn" role="alert">{{ submitError }}</p>

      <form class="panel" novalidate @submit.prevent="next">
        <!-- 1. Dados -->
        <div v-show="step === 0" class="stack">
          <UiField v-model="customer.name" label="Nome" required :error="errors.name" />
          <UiField label="Telefone (WhatsApp)" required :error="errors.phone" hint="Com DDD.">
            <template #default="{ id, describedBy, invalid }">
              <input
                :id="id"
                class="control"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                :aria-invalid="invalid || undefined"
                :aria-describedby="describedBy"
                :value="formatPhone(customer.phone)"
                @input="customer.phone = ($event.target as HTMLInputElement).value"
              />
            </template>
          </UiField>
          <div class="field">
            <label for="obs">Observações do pedido</label>
            <textarea id="obs" v-model="notes" class="control ta" rows="2" maxlength="200" />
          </div>
        </div>

        <!-- 2. Entrega -->
        <div v-show="step === 1" class="stack">
          <fieldset class="choice">
            <legend>Como você quer receber?</legend>
            <label
              ><input v-model="deliveryType" type="radio" value="pickup" /> Retirada na loja</label
            >
            <label><input v-model="deliveryType" type="radio" value="delivery" /> Delivery</label>
          </fieldset>
          <template v-if="deliveryType === 'delivery'">
            <component
              :is="DeliverySlot"
              v-if="DeliverySlot"
              v-model="deliverySel"
              :tenant-id="tenant.id"
              :subtotal-cents="cart.subtotalCents"
            />
            <DeliveryFallback
              v-else
              v-model="deliverySel"
              :tenant-id="tenant.id"
              :subtotal-cents="cart.subtotalCents"
              :errors="errors"
            />
            <p v-if="quote" class="muted" role="status">
              <template v-if="quote.available"
                >Taxa {{ formatBRL(quote.feeCents) }} · ~{{ quote.etaMinutes }} min</template
              >
              <template v-else>{{ quote.reason ?? 'Fora da área de entrega.' }}</template>
            </p>
          </template>
        </div>

        <!-- 3. Cupom e pagamento -->
        <div v-show="step === 2" class="stack">
          <div class="coupon">
            <UiField
              v-model="couponInput"
              label="Cupom de desconto"
              :error="couponError"
              :hint="couponOk"
            />
            <UiButton variant="secondary" :loading="couponBusy" @click="applyCoupon"
              >Aplicar</UiButton
            >
            <UiButton v-if="appliedCoupon" variant="ghost" @click="removeCoupon">Remover</UiButton>
          </div>
          <component
            :is="PaymentSlot"
            v-if="PaymentSlot"
            v-model="paymentSel"
            :tenant-id="tenant.id"
            :total-cents="totals.totalCents"
          />
          <PaymentFallback
            v-else
            v-model="paymentSel"
            :tenant-id="tenant.id"
            :total-cents="totals.totalCents"
          />
        </div>

        <!-- 4. Resumo -->
        <div v-show="step === 3" class="stack">
          <CartLines :items="cart.items" :editable="false" />
          <p class="muted">
            {{ customer.name }} · {{ formatPhone(customer.phone) }}<br />
            {{ deliveryType === 'delivery' ? `Entrega: ${addressText}` : 'Retirada na loja' }}<br />
            Pagamento: {{ methodLabel[paymentSel.method] }}
          </p>
        </div>

        <TotalsBox :totals="totals" :promotions="cart.appliedPromotions" />

        <div class="actions">
          <UiButton v-if="step > 0" variant="ghost" @click="step--">Voltar</UiButton>
          <UiButton type="submit" size="lg" :loading="busy || submitting" :disabled="blocked">
            {{
              step === steps.length - 1
                ? `Confirmar pedido · ${formatBRL(totals.totalCents)}`
                : 'Continuar'
            }}
          </UiButton>
        </div>
      </form>
    </template>
    <UiSpinner v-else />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { UiButton, UiEmptyState, UiField, UiSpinner } from '@/components/ui'
import type { Coupon, DeliveryQuote, Order, PaymentMethod } from '@/domain'
import { computeTotals } from '@/domain'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatBRL } from '@/utils/format'
import { formatPhone, onlyDigits } from '@/utils/validation'
import CartLines from '../components/CartLines.vue'
import DeliveryFallback from '../components/DeliveryFallback.vue'
import PaymentFallback from '../components/PaymentFallback.vue'
import TotalsBox from '../components/TotalsBox.vue'
import { normalizeAddress, plain, validateAddress, validateCustomer } from '../lib/checkout'
import { useStoreContext } from '../lib/useStoreContext'
import { resolveCheckoutSlot, type DeliverySelection, type PaymentSelection } from '../registry'

const router = useRouter()
const { slug, tenant, status, cart } = useStoreContext()

const steps = ['Seus dados', 'Entrega', 'Pagamento', 'Resumo']
const step = ref(0)
const busy = ref(false)
const submitting = ref(false)
const submitError = ref('')
const errors = ref<Record<string, string>>({})
const unavailable = ref<string[]>([])

const customer = reactive({ name: '', phone: '' })
const notes = ref('')
const deliveryType = ref<'delivery' | 'pickup'>('pickup')
const deliverySel = ref<DeliverySelection>({})
const paymentSel = ref<PaymentSelection>({ method: 'pix' })
const methodLabel: Record<PaymentMethod, string> = { pix: 'Pix', card: 'Cartão', cash: 'Dinheiro' }

const DeliverySlot = resolveCheckoutSlot('delivery')
const PaymentSlot = resolveCheckoutSlot('payment')

// Cupom
const couponInput = ref(cart.couponCode ?? '')
const couponError = ref('')
const couponOk = ref('')
const couponBusy = ref(false)
const appliedCoupon = ref<{ code: string; discountCents: number; coupon?: Coupon } | null>(null)

const quote = computed<DeliveryQuote | undefined>(() => deliverySel.value.quote)
const feeCents = computed(() =>
  deliveryType.value === 'delivery' && quote.value?.available ? quote.value.feeCents : 0,
)
const totals = computed(() =>
  computeTotals(
    cart.items,
    feeCents.value,
    cart.promoDiscountCents + (appliedCoupon.value?.discountCents ?? 0),
  ),
)
const blockers = computed(() => unavailable.value)
const blocked = computed(() => !!(status.value && !status.value.open) || blockers.value.length > 0)
const addressText = computed(() => {
  const a = deliverySel.value.address
  return a ? `${a.street}, ${a.number} - ${a.neighborhood}, ${a.city}/${a.state}` : '—'
})

// Revalida o cupom quando o subtotal muda.
watch(
  () => cart.netSubtotalCents,
  () => appliedCoupon.value && void applyCoupon(),
)
watch(
  tenant,
  (t) => {
    if (t && cart.couponCode && !appliedCoupon.value) void applyCoupon()
  },
  { immediate: true },
)
watch([deliveryType], () => (errors.value = {}))

async function applyCoupon() {
  const t = tenant.value
  const code = couponInput.value.trim().toUpperCase()
  couponError.value = ''
  couponOk.value = ''
  if (!t || !code) {
    couponError.value = code ? '' : 'Digite um código.'
    return
  }
  couponBusy.value = true
  try {
    const r = await services.coupons.validate(t.id, code, cart.netSubtotalCents)
    if (r.valid) {
      appliedCoupon.value = { code, discountCents: r.discountCents, coupon: r.coupon }
      cart.couponCode = code
      couponInput.value = code
      couponOk.value = `Cupom aplicado: − ${formatBRL(r.discountCents)}`
    } else {
      appliedCoupon.value = null
      cart.couponCode = undefined
      couponError.value = r.reason ?? 'Cupom inválido.'
    }
  } catch (e) {
    couponError.value = errorMessage(e)
  } finally {
    couponBusy.value = false
  }
}

function removeCoupon() {
  appliedCoupon.value = null
  cart.couponCode = undefined
  couponInput.value = ''
  couponOk.value = ''
  couponError.value = ''
}

/** Cota o frete para o endereço atual (usa a cotação do slot externo, se já houver). */
async function ensureQuote(): Promise<boolean> {
  const t = tenant.value!
  const addr = normalizeAddress(deliverySel.value.address ?? {})
  const q = await services.delivery.quote(t.id, addr, cart.subtotalCents)
  deliverySel.value = { address: addr, quote: q }
  return q.available
}

async function next() {
  if (blocked.value) return
  errors.value = {}
  submitError.value = ''
  if (step.value === 0) {
    errors.value = validateCustomer(customer)
    if (Object.keys(errors.value).length) return
  } else if (step.value === 1 && deliveryType.value === 'delivery') {
    errors.value = validateAddress(deliverySel.value.address ?? {})
    if (Object.keys(errors.value).length) return
    busy.value = true
    try {
      if (!(await ensureQuote())) return
    } catch (e) {
      submitError.value = errorMessage(e)
      return
    } finally {
      busy.value = false
    }
  } else if (step.value === 2) {
    const sel = paymentSel.value as PaymentSelection & { cardToken?: string }
    if (sel.method === 'card' && 'cardToken' in sel && !sel.cardToken) {
      submitError.value = 'Informe os dados do cartão para continuar.'
      return
    }
    if (
      paymentSel.value.method === 'cash' &&
      paymentSel.value.changeForCents !== undefined &&
      paymentSel.value.changeForCents < totals.value.totalCents
    ) {
      submitError.value = 'O valor do troco deve cobrir o total do pedido.'
      return
    }
  }
  if (step.value < steps.length - 1) {
    step.value++
    return
  }
  await submit()
}

/** Confere cardápio atual: bloqueia indisponíveis e atualiza preços. */
async function checkItems(): Promise<boolean> {
  const t = tenant.value!
  const products = await services.menu.listProducts(t.id)
  const bad: string[] = []
  for (const line of cart.items) {
    const p = products.find((x) => x.id === line.productId)
    if (!p || !p.available) bad.push(line.name)
    else if (p.priceCents !== line.unitPriceCents) cart.syncPrice(line.id, p.priceCents)
  }
  unavailable.value = bad
  return bad.length === 0
}

async function submit() {
  const t = tenant.value
  if (!t || submitting.value) return
  submitting.value = true
  try {
    if (status.value && !status.value.open) return
    if (!(await checkItems())) {
      step.value = 3
      return
    }
    await cart.refreshPromotions()
    const promoDiscount = cart.promoDiscountCents
    // Revalida o cupom com o subtotal atual (já com as promoções: regra acumulativa).
    let discount = appliedCoupon.value?.discountCents ?? 0
    let code = appliedCoupon.value?.code
    if (code) {
      const r = await services.coupons.validate(t.id, code, cart.netSubtotalCents)
      discount = r.valid ? r.discountCents : 0
      if (!r.valid) {
        code = undefined
        appliedCoupon.value = null
        submitError.value = r.reason ?? 'O cupom não é mais válido.'
        step.value = 2
        return
      }
    }
    const isDelivery = deliveryType.value === 'delivery'
    if (isDelivery && !(await ensureQuote())) {
      step.value = 1
      return
    }
    const q = deliverySel.value.quote
    const total = computeTotals(
      cart.items,
      isDelivery ? (q?.feeCents ?? 0) : 0,
      promoDiscount + discount,
    ).totalCents
    const order: Order = await services.orders.create(t.id, {
      items: cart.items.map((i) => ({
        productId: i.productId,
        name: i.name,
        unitPriceCents: i.unitPriceCents,
        quantity: i.quantity,
        options: plain(i.options),
        notes: i.notes,
      })),
      customer: { name: customer.name.trim(), phone: onlyDigits(customer.phone) },
      delivery: isDelivery
        ? {
            type: 'delivery',
            address: deliverySel.value.address,
            feeCents: q?.feeCents ?? 0,
            etaMinutes: q?.etaMinutes,
          }
        : { type: 'pickup', feeCents: 0 },
      payment: { method: paymentSel.value.method, changeForCents: paymentSel.value.changeForCents },
      couponCode: code,
      discountCents: promoDiscount + discount,
      promotions: cart.appliedPromotions.length ? plain(cart.appliedPromotions) : undefined,
      notes: notes.value.trim() || undefined,
    })
    try {
      const payment = await services.payments.create(t.id, {
        orderId: order.id,
        method: paymentSel.value.method,
        amountCents: total,
        changeForCents: paymentSel.value.changeForCents,
        cardToken: (paymentSel.value as { cardToken?: string }).cardToken,
      })
      void payment
      if (code) await services.coupons.redeem(t.id, code)
    } catch (e) {
      services.errors.captureException(e, {
        where: 'storefront.checkout.postOrder',
        orderId: order.id,
      })
    }
    services.analytics.track('order_created', { totalCents: total })
    cart.clear()
    await router.push(destination(order.id))
  } catch (e) {
    submitError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}

/** Usa a tela do `tracking` (`/:slug/pedido/:id`) se existir; senão a confirmação simples. */
function destination(orderId: string) {
  const tracking = `/${slug.value}/pedido/${orderId}`
  const r = router.resolve(tracking)
  return r.name && r.name !== 'not-found' ? tracking : `/${slug.value}/pedido-confirmado/${orderId}`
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
.steps {
  display: flex;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
  overflow-x: auto;
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.steps li {
  flex: none;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
}
.steps .now {
  background: color-mix(in oklch, var(--primary) 14%, transparent);
  color: var(--primary);
  font-weight: 600;
}
.steps .done {
  color: var(--success);
}
.panel,
.stack {
  display: grid;
  gap: 1rem;
}
.choice {
  display: grid;
  gap: 0.5rem;
  border: 0;
  padding: 0;
}
.choice legend {
  font-weight: 600;
  margin-bottom: 0.25rem;
}
.choice label {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.875rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.ta {
  height: auto;
  padding: 0.5rem 0.875rem;
}
.coupon {
  display: flex;
  gap: 0.5rem;
  align-items: end;
}
.coupon > :first-child {
  flex: 1;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
@media (max-width: 40rem) {
  .page {
    padding-bottom: 6.5rem;
  }
  .steps {
    position: sticky;
    top: 3.25rem;
    z-index: 9;
    margin: 0 -1rem;
    padding: 0.5rem 1rem;
    background: var(--background);
    scrollbar-width: none;
  }
  .actions {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 30;
    padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
    border-top: 1px solid var(--border);
    background: var(--background);
  }
  .actions > * {
    flex: 1;
    min-height: 3rem;
  }
}
.muted {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}
.warn {
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  background: color-mix(in oklch, var(--warning) 18%, transparent);
}
</style>
