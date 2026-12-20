# Promoções e relatórios (`promos-reports`) — agente 8

**O que implementar:** CRUD de cupons no admin, aplicação no carrinho, dashboard de vendas (faturamento, ticket médio, top produtos), export CSV.

**Serviços usados (`src/services/contracts.ts`):** CouponService, PromotionService, ReportService

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-8)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.

## Promoções automáticas

`/admin/promotions` (CRUD via `PromotionService`; motor puro em `lib/promotions.ts`). A vitrine (`storefront/stores/cart.ts`)
busca `listActive` e aplica `applyPromotions` no carrinho/checkout; `TotalsBox` mostra uma linha por promoção.
**Regra com cupom: acumulativa** — a promoção abate primeiro e o cupom incide sobre o subtotal já com promoção
(inclusive pedido mínimo). O desconto total nunca passa do subtotal. O pedido grava `promotions[]` (snapshot) e
`totals.discountCents` = promoções + cupom; `order.coupon.discountCents` fica só com a parte do cupom.
Relatórios: `topPromotions` e `promoDiscountCents`.
