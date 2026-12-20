# Lançamento e conformidade (`launch`) — agente 10

**O que implementar:** Landing page do SaaS, onboarding de lojas, termos/privacidade, banner de cookies/consentimento (LGPD), analytics e error reporting, SEO.

**Serviços usados (`src/services/contracts.ts`):** ConsentService, AnalyticsService, ErrorReporter, TenantService

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-10)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.
