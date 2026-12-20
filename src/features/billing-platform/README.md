# Billing e painel da plataforma (`billing-platform`) — agente 9

**O que implementar:** Planos e assinatura da loja (limites, upgrade, faturas), painel superadmin (lojas, MRR, suspender loja, planos).

**Serviços usados (`src/services/contracts.ts`):** BillingService, TenantService, ReportService (platformSummary)

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-9)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.
