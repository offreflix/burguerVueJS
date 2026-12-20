# Billing e painel da plataforma (`billing-platform`)

Monetização do SaaS, **100% simulada** (sem gateway, sem backend). Tudo passa por `services.billing`,
`services.tenants`, `services.orders`, `services.menu`, `services.auth`.

## Rotas

| Rota                                  | Área             | Descrição                                                                                                                                            |
| ------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/planos`                             | pública          | Preços (Start/Pro/Scale), toggle mensal/anual (-20%), CTA para `/login?redirect=/admin/billing&plan=&interval=`                                      |
| `/admin/billing`                      | owner/superadmin | Plano atual, trial (banner + contagem), uso vs limites (`role=progressbar`), trocar/cancelar/reativar, método de pagamento, faturas (pagar simulado) |
| `/admin/billing/invoices/:id/receipt` | owner            | Recibo imprimível (`window.print`)                                                                                                                   |
| `/admin/onboarding`                   | owner            | Checklist: dados da loja, 1º produto, horário, entrega, pagamento, publicar                                                                          |
| `/platform/stores`                    | superadmin       | MRR/ARR, churn (simulado), inadimplência, lista de lojas, suspender/reativar                                                                         |
| `/platform/stores/:id`                | superadmin       | Detalhe, faturas, impersonar (mock)                                                                                                                  |

## API para outras features — `@/features/billing-platform/public`

```ts
import { usePlanLimits, checkPlanLimit, assertWithinPlan } from '@/features/billing-platform/public'

const limits = usePlanLimits() // em componentes
limits.canAdd('products') // { allowed, limit, used, remaining, message }  -> desabilite "Novo produto"
await limits.refresh() // após criar/remover

await assertWithinPlan(tenantId, 'products') // em stores: lança ApiError(402) se estourar
```

Chaves: `products`, `ordersPerMonth` (pedidos do mês corrente, sem cancelados), `staff`.
O plano efetivo cai para o mais barato quando o teste expira ou a assinatura está cancelada.
`useEffectiveTenantId()` devolve `session.tenantId` ou, para superadmin, a loja impersonada
(`useImpersonation()`; chave `burguer:v1:impersonate`).

Componentes prontos para layouts/outras telas (não editei layouts): `components/TrialBanner.vue`
(prop `subscription`), `components/OnboardingBar.vue` (barra de progresso, some ao completar),
`components/ImpersonationBanner.vue`. **Pendente de integração nos layouts** (AdminLayout).

## Extensões aditivas ao núcleo

- `domain/billing.ts`: `Plan.yearlyPriceCents/description/highlighted`, `Subscription.interval/canceledAt`,
  `Invoice.number/description`, `BillingPaymentMethod`.
- `BillingService`: `changePlan(tenantId, planId, interval?)`, `startTrial`, `resume`, `payInvoice`,
  `getPaymentMethod`, `setPaymentMethod` (mock em `services/mock/billing.service.ts`; stub HTTP atualizado).
- Seed: planos com descrição/anual, assinatura e 4 faturas (1 em aberto) relativas a "agora".
- Lojas "simuladas" do painel (`lib/platform.ts`, marcadas `demo`) são só de apresentação, não vão ao storage de serviços.

## Backend real: mapeamento Stripe / Asaas

- **Plano** -> `Product` + `Price` (Stripe: um Price mensal e um anual por plano; `lookup_key` = `plan.id`+intervalo).
  Asaas: não tem catálogo; guarde planos no seu banco e crie `subscriptions` com `value` e `cycle` (MONTHLY/YEARLY).
- **Assinatura** (`Subscription`) -> Stripe `Subscription` (`status`: trialing/active/past_due/canceled, `trial_end`,
  `cancel_at_period_end`, `current_period_end`) / Asaas `subscription`. Trial: `trial_period_days=14` (Stripe) ou
  primeira cobrança com `nextDueDate` +14 dias (Asaas).
- **Checkout/troca de plano** (`changePlan`) -> Stripe Checkout Session (`mode=subscription`) ou
  `subscriptions.update` com `proration_behavior`; Asaas: `PUT /subscriptions/:id`. O backend devolve a URL de checkout.
- **Cancelar/reativar** -> `cancel_at_period_end=true/false` (Stripe) / `DELETE /subscriptions/:id` (Asaas).
- **Faturas** -> Stripe `Invoice` (`hosted_invoice_url`, `invoice_pdf`) / Asaas `payment` (`invoiceUrl`, boleto/Pix).
  "Pagar fatura" abre `hosted_invoice_url`/`invoiceUrl`; o recibo real vem do provedor.
- **Método de pagamento** -> Stripe `PaymentMethod` via Elements/SetupIntent (cartão nunca toca seu servidor);
  Asaas: tokenização de cartão (`creditCardToken`). Guarde só `brand/last4/exp`.
- **Webhooks** (rota pública `POST /webhooks/<gateway>`, valide assinatura `Stripe-Signature` / `asaas-access-token`,
  idempotência por `event.id`):
  `invoice.paid`/`PAYMENT_RECEIVED` -> fatura `paid`, assinatura `active`;
  `invoice.payment_failed`/`PAYMENT_OVERDUE` -> `past_due` (+ dunning e suspensão após N dias);
  `customer.subscription.updated|deleted` -> sincroniza plano/status/período;
  `customer.subscription.trial_will_end` -> e-mail 3 dias antes.
- **Limites**: reaplicar no backend (402) antes de criar produto/usuário/pedido; contadores por período.
- **Superadmin**: MRR = soma do valor mensal das assinaturas `active` (anuais /12); churn = cancelamentos no período
  / base inicial; inadimplência = faturas `open` vencidas. Impersonação real: token curto com claim `act` + trilha de auditoria.
