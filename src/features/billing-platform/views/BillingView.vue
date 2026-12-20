<template>
  <main class="bp-page">
    <header class="bp-row bp-spread">
      <div>
        <span class="bp-eyebrow">Admin</span>
        <h1>Assinatura e cobrança</h1>
      </div>
      <UiButton to="/admin/onboarding" variant="secondary" size="sm">Primeiros passos</UiButton>
    </header>

    <p v-if="!tenantId" class="bp-notice" role="status">
      Selecione uma loja (impersonar em /platform) para ver a cobrança.
    </p>
    <UiSpinner v-else-if="loading && !snap" label="Carregando assinatura" />
    <p v-else-if="error" class="bp-error" role="alert">{{ error }}</p>

    <template v-else-if="snap">
      <TrialBanner :subscription="snap.subscription" hide-action />
      <p v-if="snap.subscription?.status === 'past_due'" class="bp-notice danger" role="alert">
        Há faturas em atraso. Pague para evitar a suspensão da loja.
      </p>
      <p v-if="message" class="bp-notice" role="status">{{ message }}</p>

      <section class="bp-card" aria-labelledby="cur">
        <div class="bp-row bp-spread">
          <h2 id="cur">Plano atual: {{ snap.plan?.name ?? 'Nenhum' }}</h2>
          <UiBadge v-if="snap.subscription" :tone="SUBSCRIPTION_TONE[snap.subscription.status]">
            {{ SUBSCRIPTION_LABEL[snap.subscription.status] }}
          </UiBadge>
        </div>
        <p v-if="snap.subscription" class="bp-muted">
          <template v-if="snap.subscription.cancelAtPeriodEnd">
            Cancelamento agendado: acesso até {{ formatDate(snap.subscription.currentPeriodEnd) }}.
          </template>
          <template v-else-if="snap.subscription.status === 'trialing'">
            Teste termina em {{ formatDate(snap.subscription.trialEndsAt ?? '') }}.
          </template>
          <template v-else>
            Próxima renovação em {{ formatDate(snap.subscription.currentPeriodEnd) }} ({{
              snap.subscription.interval === 'year' ? 'anual' : 'mensal'
            }}).
          </template>
        </p>
        <p v-else class="bp-muted">Sem assinatura. Inicie um teste grátis ou escolha um plano.</p>
        <div class="bp-row">
          <UiButton v-if="canTrial" :loading="busy" @click="startTrial">
            Iniciar teste de {{ TRIAL_DAYS }} dias (Pro)
          </UiButton>
          <UiButton
            v-if="snap.subscription?.cancelAtPeriodEnd"
            variant="secondary"
            :loading="busy"
            @click="resume"
          >
            Reativar assinatura
          </UiButton>
          <UiButton
            v-else-if="
              snap.subscription &&
              snap.subscription.status !== 'canceled' &&
              (snap.plan?.priceCents ?? 0) > 0
            "
            variant="ghost"
            @click="confirmCancel = true"
          >
            Cancelar assinatura
          </UiButton>
        </div>
      </section>

      <section class="bp-card" aria-labelledby="use">
        <h2 id="use">Uso do plano</h2>
        <div class="bp-grid">
          <UsageBar v-for="u in usage" :key="u.key" :item="u" />
        </div>
      </section>

      <section aria-labelledby="chg" class="plansSec">
        <div class="bp-row bp-spread">
          <h2 id="chg">Trocar de plano</h2>
          <IntervalToggle v-model="interval" />
        </div>
        <div class="bp-grid">
          <PlanCard
            v-for="p in snap.plans"
            :key="p.id"
            :plan="p"
            :interval="interval"
            :current="isCurrent(p)"
          >
            <UiButton v-if="isCurrent(p)" variant="secondary" disabled>Plano atual</UiButton>
            <UiButton v-else :variant="p.highlighted ? 'primary' : 'secondary'" @click="target = p">
              {{ p.priceCents < (snap.plan?.priceCents ?? 0) ? 'Fazer downgrade' : 'Escolher' }}
              {{ p.name }}
            </UiButton>
          </PlanCard>
        </div>
      </section>

      <section class="bp-card" aria-labelledby="pm">
        <h2 id="pm">Método de pagamento</h2>
        <p v-if="method" class="bp-row">
          <strong>{{ method.brand.toUpperCase() }} •••• {{ method.last4 }}</strong>
          <span class="bp-muted"
            >{{ method.holder }} · vence {{ String(method.expMonth).padStart(2, '0') }}/{{
              method.expYear
            }}</span
          >
        </p>
        <p v-else class="bp-muted">Nenhum método cadastrado.</p>
        <p class="bp-muted">
          Simulação: usamos só bandeira e os 4 últimos dígitos. Nenhum número de cartão é
          armazenado.
        </p>
        <form class="pmForm" novalidate @submit.prevent="savePm">
          <UiField v-model="pm.holder" label="Nome no cartão" required :error="pmErrors.holder" />
          <UiField
            v-model="pm.number"
            label="Número do cartão (não será salvo)"
            required
            :error="pmErrors.number"
          />
          <UiField v-model="pm.exp" label="Validade (MM/AAAA)" required :error="pmErrors.exp" />
          <UiButton type="submit" :loading="busy"
            >{{ method ? 'Atualizar' : 'Adicionar' }} método</UiButton
          >
        </form>
      </section>

      <section class="bp-card" aria-labelledby="inv">
        <h2 id="inv">Faturas</h2>
        <UiEmptyState v-if="!invoices.length" title="Nenhuma fatura ainda" />
        <div v-else class="bp-table-wrap">
          <table class="bp-table">
            <caption class="sr">
              Histórico de faturas
            </caption>
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Descrição</th>
                <th scope="col">Emissão</th>
                <th scope="col">Vencimento</th>
                <th scope="col" class="bp-num">Valor</th>
                <th scope="col">Status</th>
                <th scope="col"><span class="sr">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="i in invoices" :key="i.id">
                <td>{{ i.number ?? i.id }}</td>
                <td>{{ i.description ?? 'Assinatura' }}</td>
                <td>{{ formatDate(i.issuedAt) }}</td>
                <td>{{ formatDate(i.dueAt) }}</td>
                <td class="bp-num">{{ formatBRL(i.amountCents) }}</td>
                <td>
                  <UiBadge :tone="INVOICE_TONE[i.status]">{{ INVOICE_LABEL[i.status] }}</UiBadge>
                </td>
                <td class="bp-row">
                  <UiButton v-if="i.status === 'open'" size="sm" @click="payTarget = i"
                    >Pagar fatura</UiButton
                  >
                  <UiButton
                    v-if="i.status === 'paid'"
                    size="sm"
                    variant="secondary"
                    :to="`/admin/billing/invoices/${i.id}/receipt`"
                  >
                    Recibo
                  </UiButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <UiModal
      :model-value="!!target"
      :title="`Mudar para ${target?.name ?? ''}`"
      @update:model-value="target = null"
    >
      <template v-if="target">
        <p>
          Novo valor:
          <strong>{{ formatBRL(cyclePriceCents(target, interval)) }}</strong>
          por {{ interval === 'year' ? 'ano' : 'mês' }}. A mudança vale imediatamente (simulado).
        </p>
      </template>
      <template #footer>
        <UiButton variant="secondary" @click="target = null">Voltar</UiButton>
        <UiButton :loading="busy" @click="changePlan">Confirmar mudança</UiButton>
      </template>
    </UiModal>

    <ConfirmDialog
      :open="confirmCancel"
      title="Cancelar assinatura?"
      message="Você mantém o acesso até o fim do período atual e depois volta ao plano gratuito."
      confirm-label="Cancelar assinatura"
      @confirm="cancelSub"
      @cancel="confirmCancel = false"
    />
    <ConfirmDialog
      :open="!!payTarget"
      title="Pagar fatura"
      :message="`Simular o pagamento de ${payTarget ? formatBRL(payTarget.amountCents) : ''}? Nenhuma cobrança real é feita.`"
      confirm-label="Pagar (simulado)"
      @confirm="payInvoice"
      @cancel="payTarget = null"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BillingInterval, BillingPaymentMethod, Invoice, Plan } from '@/domain'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { UiBadge, UiButton, UiEmptyState, UiField, UiModal, UiSpinner } from '@/components/ui'
import { services } from '@/services/container'
import { errorMessage } from '@/utils/errors'
import { formatBRL, formatDate } from '@/utils/format'
import { useEffectiveTenantId } from '../composables'
import IntervalToggle from '../components/IntervalToggle.vue'
import PlanCard from '../components/PlanCard.vue'
import TrialBanner from '../components/TrialBanner.vue'
import UsageBar from '../components/UsageBar.vue'
import {
  buildUsage,
  cyclePriceCents,
  INVOICE_LABEL,
  INVOICE_TONE,
  SUBSCRIPTION_LABEL,
  SUBSCRIPTION_TONE,
  TRIAL_DAYS,
} from '../lib/plans'
import { detectBrand, parseCard, parseExpiry } from '../lib/card'
import { loadPlanSnapshot, type PlanSnapshot } from '../usePlanLimits'
import '../styles.css'

const tenantId = useEffectiveTenantId()
const snap = ref<PlanSnapshot | null>(null)
const invoices = ref<Invoice[]>([])
const method = ref<BillingPaymentMethod | null>(null)
const loading = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const message = ref('')
const interval = ref<BillingInterval>('month')
const target = ref<Plan | null>(null)
const payTarget = ref<Invoice | null>(null)
const confirmCancel = ref(false)
const pm = ref({ holder: '', number: '', exp: '' })
const pmErrors = ref<Record<string, string>>({})

const usage = computed(() =>
  snap.value?.plan ? buildUsage(snap.value.plan.limits, snap.value.used) : [],
)
const canTrial = computed(
  () => !snap.value?.subscription?.trialEndsAt && (snap.value?.plan?.priceCents ?? 0) === 0,
)
const isCurrent = (p: Plan) =>
  snap.value?.plan?.id === p.id &&
  (p.priceCents === 0 || (snap.value.subscription?.interval ?? 'month') === interval.value)

async function load() {
  const id = tenantId.value
  if (!id) return
  loading.value = true
  error.value = null
  try {
    const [s, inv, m] = await Promise.all([
      loadPlanSnapshot(id),
      services.billing.listInvoices(id),
      services.billing.getPaymentMethod(id),
    ])
    snap.value = s
    invoices.value = inv
    method.value = m
    interval.value = s.subscription?.interval ?? 'month'
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function run(fn: () => Promise<unknown>, ok: string) {
  busy.value = true
  message.value = ''
  try {
    await fn()
    await load()
    message.value = ok
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

const startTrial = () => {
  const pro = snap.value?.plans.find((p) => p.highlighted) ?? snap.value?.plans[1]
  if (pro && tenantId.value)
    void run(() => services.billing.startTrial(tenantId.value!, pro.id), 'Teste iniciado!')
}
const resume = () =>
  void run(() => services.billing.resume(tenantId.value!), 'Assinatura reativada.')
async function cancelSub() {
  confirmCancel.value = false
  await run(
    () => services.billing.cancel(tenantId.value!),
    'Cancelamento agendado para o fim do período.',
  )
}
async function changePlan() {
  const plan = target.value
  if (!plan) return
  await run(
    () => services.billing.changePlan(tenantId.value!, plan.id, interval.value),
    `Plano alterado para ${plan.name}.`,
  )
  target.value = null
}
async function payInvoice() {
  const inv = payTarget.value
  if (!inv) return
  await run(
    () => services.billing.payInvoice(tenantId.value!, inv.id),
    'Pagamento simulado confirmado.',
  )
  payTarget.value = null
}
async function savePm() {
  const errs: Record<string, string> = {}
  const card = parseCard(pm.value.number)
  const exp = parseExpiry(pm.value.exp)
  if (!pm.value.holder.trim()) errs.holder = 'Informe o nome.'
  if (!card) errs.number = 'Número de cartão inválido.'
  if (!exp) errs.exp = 'Use MM/AAAA, no futuro.'
  pmErrors.value = errs
  if (Object.keys(errs).length || !card || !exp) return
  await run(
    () =>
      services.billing.setPaymentMethod(tenantId.value!, {
        brand: detectBrand(card.digits),
        last4: card.last4,
        holder: pm.value.holder.trim(),
        expMonth: exp.month,
        expYear: exp.year,
      }),
    'Método de pagamento salvo.',
  )
  pm.value = { holder: '', number: '', exp: '' } // o número nunca permanece em memória
}

watch(tenantId, () => void load(), { immediate: true })
</script>

<style scoped>
.plansSec {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.pmForm {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  align-items: end;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
