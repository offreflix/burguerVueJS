# Autenticação e contas (`auth`) — agente 1

**O que implementar:** Login, cadastro (cliente e dono de loja), recuperação de senha, gestão de equipe (staff), guard de rotas por papel, perfil.

**Serviços usados (`src/services/contracts.ts`):** AuthService, TenantService (criar loja no cadastro de dono)

**Regras:** trabalhe só nesta pasta (rotas, views, componentes, stores e testes `*.test.ts`).
Registre rotas/navegação no `index.ts` (manifesto). Use `services` de `@/services/container`, `@/components/ui`
e `@/utils`. Mude `contracts.ts` ou o mock correspondente (`TODO(agent-1)`) só se estritamente necessário.
Veja `docs/ARCHITECTURE.md`.
