# Acompanhamento do pedido e notificações (`tracking`)

Mock-first: tudo via `services` (`orders`, `notifications`) + duas coleções mock da feature.

## Rotas

| Rota                     | Descrição                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/:slug/pedido/:orderId` | Pública. Linha do tempo em tempo real (`OrderService.subscribe`), previsão (`estimateEta`), itens, totais, pagamento, endereço, cancelar (só `pending_payment`/`received`), compartilhar link, avaliação 1–5 após entrega, "não encontrado". |
| `/:slug/meus-pedidos`    | Pública. Busca pedidos por telefone (mock: filtro normalizado no cliente).                                                                                                                                                                   |
| `/admin/notifications`   | Central (lidas/não lidas, marcar todas) + Caixa de saída (mensagens ao cliente com link `wa.me`).                                                                                                                                            |

`components/NotificationBell.vue` (`:tenant-id`) é o sino com contador; o layout admin pode adotá-lo
(a feature não edita layouts). Hoje o contador aparece no título de `/admin/notifications`.

## Arquivos

- `domain.ts` — regras puras: `buildTimeline`, `estimateEta`, `canCustomerCancel`, `statusMessage`, `buildWaLink`, tipos `OrderRating`/`OutboxMessage`.
- `service.ts` — `ratingService` e `outboxService` (coleções mock `tracking-ratings`/`tracking-outbox`, aditivas, sem tocar em contracts/db).
- `notifiers.ts` — `Notifier`, `WhatsAppNotifier` e `EmailNotifier` MOCK: só registram na caixa de saída (idempotente por pedido+status+canal). Nada é enviado.
- `bridge.ts` — `ensureBridge()`: ouve `orders.subscribe` e gera notificações internas (novo pedido, pagamento, cancelamento) e mensagens ao cliente a cada status. Roda enquanto o painel admin ou a página de rastreio estiverem abertos (dedupe por link/chave).

## Plugando o backend

1. **Avaliação:** `ratingService` -> `GET/POST /tenants/:t/orders/:id/rating` (1 por pedido; só pedido entregue).
2. **Meus pedidos:** `GET /tenants/:t/orders?phone=` exigindo verificação (OTP por WhatsApp/SMS) — o mock não protege dados.
3. **Rastreio público:** usar token opaco no link (não o id sequencial) e endpoint público `GET /public/orders/:token` + SSE/WebSocket.
4. **Gerador de mensagens:** mover `bridge.ts` para o servidor (trigger/worker em cada mudança de status, também pagamentos via webhook). `NotificationService` -> endpoints da doc de arquitetura.
5. **WhatsApp Business API (Cloud API da Meta):** `WhatsAppNotifier.notify` -> `POST https://graph.facebook.com/v{N}/{phone_number_id}/messages` com `type: "template"` (templates aprovados fora da janela de 24h, um por status; variáveis: número do pedido, nome da loja, link). Exige opt-in do cliente (LGPD), webhook de status de entrega (`sent/delivered/read/failed`) para atualizar o `OutboxMessage`, e token no servidor — nunca no front.
6. **E-mail transacional:** `EmailNotifier.notify` -> provedor (Resend, SES, Postmark, SendGrid) com templates por status, remetente/domínio autenticados (SPF/DKIM/DMARC), link de descadastro e webhooks de bounce/complaint.
7. Troque `outboxService` por tabela `message_outbox` (tenant_id, channel, to, status, provider_id, error, created_at) com retries/idempotência (`order_id+status+channel`).
8. Push do navegador/som de novo pedido: fora do escopo do mock (ver `kitchen`).
