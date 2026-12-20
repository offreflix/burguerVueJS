# Cozinha / gestão de pedidos (`kitchen`) — agente 6

**O que implementar:** Painel kanban de pedidos em tempo real (admin), transições de status, alerta sonoro, impressão; migrar /requests (legado) para OrderService.

**Serviços usados (`src/services/contracts.ts`):** OrderService (subscribe), NotificationService

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-6)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.
