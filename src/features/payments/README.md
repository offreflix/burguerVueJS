# Pagamentos (`payments`) — agente 4

**O que implementar:** Escolha de forma de pagamento, Pix (QR/copia-e-cola), cartão (mock tokenizado), dinheiro/troco, tela de status do pagamento, estorno.

**Serviços usados (`src/services/contracts.ts`):** PaymentService, OrderService

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-4)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.
