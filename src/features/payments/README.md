# Pagamentos (`payments`) — agente 4

Pagamentos **100% simulados** (sem gateway). Toda a UI usa `services.payments`; trocar o mock por HTTP não muda telas.

## Entregas

- **Componentes** (`import { ... } from '@/features/payments'`):
  - `PaymentStep` — seleção Pix/cartão/dinheiro (`v-model` = `PaymentSelection`, evento `valid`). Cartão usa `CardForm`; dinheiro usa `CashChange` (troco validado >= total).
  - `PixPayment` — QR **FAKE** em SVG (placeholder determinístico, não escaneável), copia-e-cola, contador de expiração e botões _Simular pagamento aprovado/recusado_ (props `canSimulate`, só modo mock).
  - `CardForm` — máscara, Luhn, validade, CVV, bandeira. **Nunca persiste** número/CVV: emite `{ cardToken, brand, last4 }` (token fake `tok_mock_<bandeira>_<last4>`) e zera os campos. Final `0002` = recusado.
  - `PaymentStatusBadge`, `CashChange`.
- **Composable** `usePayment(orderId, { tenantId?, pollMs? })`: `payment`, `status` (pending/paid/failed/expired/refunded), `secondsLeft`, `create`, `refresh`, `simulate`, `canSimulate`. Usa `subscribe` + polling de segurança; limpa tudo ao sair do escopo.
- **Mock** (`src/services/mock/payment.service.ts`): idempotência (`idempotencyKey` ou pedido+método), Pix com expiração de 15 min (expira lazy ao ler -> pedido cancelado), cartão aprova/recusa pelo token, dinheiro com troco validado, reembolso idempotente, transições finais protegidas (webhook duplicado é ignorado). Pagamento aprovado move o pedido `pending_payment -> received`.
- **Admin** `/admin/payments` (owner/staff): resumo do dia, filtros método/status, reembolso com confirmação.
- Mudanças aditivas em contratos: `Payment.card/idempotencyKey/failureReason/refundedAt`, `CreatePaymentInput.idempotencyKey`, `PaymentService.list?`.

## Uso no checkout (storefront)

```ts
const order = await services.orders.create(tenantId, input) // pix/cartão => pending_payment
const pay = usePayment(order.id)
await pay.create({
  method,
  amountCents: order.totals.totalCents,
  changeForCents,
  cardToken,
  idempotencyKey: order.id + ':' + method,
})
```

## Mapeamento para gateway real (apenas texto)

| Mock                | Real                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create`            | `POST /tenants/:t/payments` -> backend cria a cobrança no gateway enviando **Idempotency-Key** (header `X-Idempotency-Key` Mercado Pago, `Idempotency-Key` Stripe; Asaas: deduplicar por `externalReference`=orderId). Responde `pix.copyPaste` + `qrCodeImage` (base64).                                                                                                                           |
| Cartão              | Front tokeniza no SDK do gateway (MercadoPago.js `createCardToken`, Stripe Elements/PaymentIntent `client_secret`); o backend recebe só o `cardToken`/`payment_method_id`. Número/CVV nunca passam por nossos servidores (escopo PCI SAQ-A). 3DS quando exigido.                                                                                                                                    |
| `simulate` / settle | **Webhook** `POST /webhooks/<gateway>`: validar assinatura (MP `x-signature`, Stripe `Stripe-Signature`, Asaas `asaas-access-token`), responder 200 rápido, buscar o estado atual na API do gateway, aplicar de forma idempotente (guardar `event_id`) e atualizar pagamento + pedido na mesma transação. Eventos: `payment.approved/paid`, `payment.failed`, `payment.expired`, `charge.refunded`. |
| `subscribe`         | SSE/WebSocket/Supabase Realtime alimentado pelo webhook; polling `GET /payments/:id` como fallback.                                                                                                                                                                                                                                                                                                 |
| `refund`            | `POST /tenants/:t/payments/:id/refund` -> MP `POST /v1/payments/{id}/refunds`, Stripe `POST /v1/refunds`, Asaas `POST /payments/{id}/refund`; confirmar via webhook, só dono/staff, registrar auditoria.                                                                                                                                                                                            |
| `list`              | `GET /tenants/:t/payments?method=&status=&from=&to=` com paginação (RLS por `tenant_id`).                                                                                                                                                                                                                                                                                                           |
| Expiração Pix       | Definida pelo gateway (campo de expiração na cobrança); evento de expiração/cron marca `expired` e cancela o pedido.                                                                                                                                                                                                                                                                                |
| Dinheiro            | Sem gateway: `paid` quando o entregador confirma o recebimento (endpoint do painel).                                                                                                                                                                                                                                                                                                                |

O backend deve recalcular o valor a partir do pedido (nunca confiar em `amountCents` do cliente) e remover `simulate`.
