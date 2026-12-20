# Arquitetura — SaaS de hamburgueria (mock-first, backend-pluggable)

App Vue 3 multi-loja. **Tudo roda em `localStorage`** (sem backend, sem pagamento real). Toda a UI conversa
com **contratos de serviço** (`src/services/contracts.ts`); trocar o mock por HTTP/Supabase é trocar o adaptador,
sem mexer em telas.

```
UI (features/*, views, layouts)  →  stores Pinia  →  services (container)  →  mock (localStorage)  |  http (futuro)
                                                        ▲ contracts.ts (interfaces) ▲
```

## Mapa de pastas

| Pasta | Conteúdo |
| --- | --- |
| `src/domain/` | Tipos TS do negócio (1 arquivo por área) + regras puras (`ORDER_TRANSITIONS`, `computeTotals`). **Dinheiro em centavos.** |
| `src/services/contracts.ts` | Interfaces assíncronas dos 13 serviços + `Services`. |
| `src/services/mock/` | `collection.ts` (infra), `db.ts` (definição das coleções), `<nome>.service.ts`, `seed/`. |
| `src/services/http/` | `client.ts` (fetch wrapper) + um stub por serviço (`NotImplementedError`). |
| `src/services/container.ts` | `services`/`useServices()`/`setServices()`/`resetServices()`; escolhe pelo `VITE_API_MODE`. |
| `src/features/<nome>/` | Uma feature por pasta; `index.ts` exporta o `FeatureManifest`. `registry.ts` agrega. |
| `src/layouts/` | `DefaultLayout`, `StoreLayout` (`/:slug`), `AdminLayout` (`/admin/*`), `PlatformLayout` (`/platform/*`), `BlankLayout`. |
| `src/components/ui/` | `UiButton`, `UiModal`, `UiField`, `UiBadge`, `UiEmptyState`, `UiSpinner`. |
| `src/composables/` | `useAsync`, `useRealtime`, `useTheme`. |
| `src/utils/` | `format` (BRL/datas/slug), `validation` (CPF/telefone/CEP/e-mail), `uuid`, `errors`. |
| `src/stores/` | `session` (AuthService), `tenant` (loja atual) + stores legados. |

> Legado: o montador de burguer (`/`, `/requests`) ainda usa `src/services/api.ts` (chave própria
> `burguer:burgers:v1`). Ele continua funcionando; a feature `kitchen` o substitui por `OrderService`.

## Como o mock funciona

`createCollection<T>(key, opts)` (`src/services/mock/collection.ts`) é a base de todos os serviços:

- **Armazenamento:** `localStorage["burguer:v1:<key>"] = { version, items }`.
- **Versionado/validado:** `opts.version` + `opts.migrate` migram dados antigos; `opts.validate` checa cada item.
  JSON inválido/versão desconhecida → cópia em `<key>:backup` e re-seed (nunca quebra a tela).
- **Seed:** `opts.seed()` só roda quando a chave **não existe** (esvaziar não re-semeia). Seeds em `mock/seed/`
  (loja demo `burguer-station`, usuários, cardápio, zonas, cupons, planos, pedidos).
- **Ids:** `uuid()` (`crypto.randomUUID`). Seeds usam ids fixos legíveis.
- **Latência:** 60 ms só em `DEV` (0 em produção e testes). `setMockLatency(ms|null)` ajusta.
- **Cópias:** resultados são `structuredClone` — mutar o retorno não altera o armazenamento.
- **Escopo por loja:** `scopeToTenant(col, tenantId)` filtra leituras, carimba `tenantId` e bloqueia acesso cruzado.
- **Tempo real:** `col.subscribe(cb)` emite `created|updated|deleted`. Mudanças de **outras abas** chegam por
  `storage` + `BroadcastChannel`; o diff contra um snapshot torna os dois canais idempotentes.
- **Reset:** `resetMockData()` apaga todas as chaves `burguer:v1:*` (útil em testes e num botão "resetar demo").

Contas demo (senha `demo123`): `owner@burguerstation.test`, `staff@burguerstation.test`,
`cliente@example.test`, `admin@burguer.test` (superadmin). Senhas em texto puro **só existem no mock**.

### Usando os serviços

```ts
import { services } from '@/services/container'          // ou useServices()
const orders = await services.orders.list(tenantId)
const off = services.orders.subscribe(tenantId, (e) => { /* e.type, e.order */ }) // chame off() ao sair
```

Em testes: `setServices({ orders: fake })` no `beforeEach`, `resetServices()` no `afterEach`; para dados reais do mock
chame `resetMockData()` antes. `useRealtime(load, subscribe)` e `useAsync(fn)` cuidam de loading/erro/limpeza.

> Produção: veja `docs/BACKEND.md` (SQL + RLS + webhooks) e `docs/DEPLOY.md` (Vercel + Supabase + go-live).

## Plugando o backend (passo a passo)

1. Defina `VITE_API_MODE=http` e `VITE_API_URL=https://api.../v1` (veja `.env.example`).
2. Em `src/services/http/<nome>.service.ts`, troque `notImplementedService` por chamadas ao `HttpClient`
   (`client.get/post/patch/delete`; erros viram `ApiError` com `status`/`code`). Mantenha a **mesma assinatura** do contrato.
   O comentário de cada método traz o endpoint sugerido. Serviço a serviço — o `container` permite misturar:
   `setServices({ orders: createOrderHttp(client) })` enquanto o resto segue em mock.
3. **Autenticação:** `createHttpClient({ getToken })` envia `Authorization: Bearer`. Implemente `AuthService`
   (JWT próprio ou Supabase Auth); `onSessionChange` pode usar `supabase.auth.onAuthStateChange`.
4. **Tempo real:** `OrderService.subscribe`, `PaymentService.subscribe`, `NotificationService.subscribe` →
   SSE (`EventSource`) ou WebSocket/Supabase Realtime. Devem devolver a função de cancelamento.
5. **Regras que o backend DEVE reaplicar** (o mock só as simula): totais do pedido (nunca confiar no cliente),
   `ORDER_TRANSITIONS`, validação de cupom/horário/zona, isolamento por `tenant_id` (RLS), limites do plano,
   número sequencial por loja, webhooks de pagamento.
6. **CSP (`vercel.json`):** inclua o domínio da API em `connect-src` (e provedores de analytics/pagamento).
   Não adicione scripts inline (a CSP usa hash/`'self'`).
7. Remova `simulate` (só mock): `payments.simulate?.()` já é `undefined` nos adaptadores HTTP.
8. Rode os testes de contrato dos mocks contra o adaptador HTTP (mesmos casos de `services.test.ts`).

### Endpoints sugeridos

| Serviço | Método → endpoint |
| --- | --- |
| auth | `getSession GET /auth/session` · `signIn POST /auth/login` · `signUp POST /auth/register` · `signOut POST /auth/logout` · `requestPasswordReset POST /auth/password-reset` · `listStaff GET /tenants/:t/staff` · `inviteStaff POST /tenants/:t/staff/invite` · `removeStaff DELETE /tenants/:t/staff/:userId` |
| tenants | `getBySlug GET /tenants/by-slug/:slug` (público) · `getById GET /tenants/:id` · `list GET /tenants` · `create POST /tenants` · `update PATCH /tenants/:id` · `setStatus PATCH /tenants/:id/status` · `isSlugAvailable GET /tenants/slug-available` |
| menu | `GET/POST/PUT/DELETE /tenants/:t/categories[/:id]` · `GET/POST/PUT/DELETE /tenants/:t/products[/:id]` · `PATCH .../products/:id/availability` · `POST /tenants/:t/uploads` · stream SSE |
| orders | `POST /tenants/:t/orders` · `GET .../orders[/:id]?status=&from=&to=` · `PATCH .../orders/:id/status` · `POST .../orders/:id/cancel` · `GET .../orders/stream` (SSE) |
| payments | `POST /tenants/:t/payments` · `GET .../payments/:id` · `GET .../orders/:orderId/payment` · `POST .../payments/:id/refund` · webhook `POST /webhooks/<gateway>` |
| delivery | `GET /cep/:cep` · `POST /tenants/:t/delivery/quote` · `GET/POST/PUT/DELETE /tenants/:t/delivery/zones[/:id]` |
| coupons | `GET/POST/PUT/DELETE /tenants/:t/coupons[/:id]` · `POST .../coupons/validate` · `POST .../coupons/redeem` |
| reports | `GET /tenants/:t/reports/summary?from=&to=` · `GET /platform/summary` |
| billing | `GET /plans` · `/platform/plans` · `GET/PUT /tenants/:t/subscription` · `POST .../subscription/cancel` · `GET /tenants/:t/invoices` · webhook do provedor |
| notifications | `GET/POST /tenants/:t/notifications` · `PATCH .../:id/read` · `POST .../read-all` · SSE |
| consent | `GET/POST /consents` · `GET /users/:id/export` · `DELETE /users/:id` |
| analytics/errors | Plausible/GA4 (após consentimento) · Sentry |

### Esquema SQL sugerido (Postgres/Supabase, resumido)

```sql
create table tenants (id uuid primary key, slug text unique not null, name text not null, logo text,
  theme jsonb not null default '{}', hours jsonb not null default '[]', contact jsonb default '{}',
  plan_id uuid, status text not null default 'trial', paused bool default false, created_at timestamptz default now());
create table users (id uuid primary key, tenant_id uuid references tenants, name text, email text unique not null,
  phone text, role text not null check (role in ('owner','staff','customer','superadmin')), created_at timestamptz default now());
create table categories (id uuid primary key, tenant_id uuid not null references tenants, name text, "order" int, active bool);
create table products (id uuid primary key, tenant_id uuid not null references tenants, category_id uuid references categories,
  name text, description text, price_cents int not null check (price_cents >= 0), image text, option_groups jsonb default '[]',
  available bool default true, "order" int);
create table orders (id uuid primary key, tenant_id uuid not null references tenants, number int not null,
  status text not null, items jsonb not null, customer jsonb not null, delivery jsonb not null, payment jsonb not null,
  subtotal_cents int, delivery_fee_cents int, discount_cents int, total_cents int, coupon jsonb, notes text,
  history jsonb default '[]', created_at timestamptz default now(), updated_at timestamptz default now(),
  unique (tenant_id, number));
create table payments (id uuid primary key, tenant_id uuid not null, order_id uuid references orders, method text, status text,
  amount_cents int, provider_ref text, pix jsonb, created_at timestamptz default now(), paid_at timestamptz);
create table delivery_zones (id uuid primary key, tenant_id uuid not null, name text, neighborhoods text[], zip_prefixes text[],
  fee_cents int, min_order_cents int, eta_minutes int, active bool);
create table coupons (id uuid primary key, tenant_id uuid not null, code text, type text, value int, min_order_cents int,
  max_uses int, used_count int default 0, starts_at timestamptz, expires_at timestamptz, active bool, unique (tenant_id, code));
create table plans (id uuid primary key, name text, price_cents int, interval text, features text[], limits jsonb, active bool);
create table subscriptions (id uuid primary key, tenant_id uuid unique references tenants, plan_id uuid references plans,
  status text, current_period_end timestamptz, trial_ends_at timestamptz, cancel_at_period_end bool);
create table invoices (id uuid primary key, tenant_id uuid references tenants, subscription_id uuid, amount_cents int, status text,
  issued_at timestamptz, due_at timestamptz, paid_at timestamptz);
create table notifications (id uuid primary key, tenant_id uuid not null, user_id uuid, type text, title text, body text,
  link text, read bool default false, created_at timestamptz default now());
create table consents (id uuid primary key, subject_id text, tenant_id uuid, kind text, granted bool, version text, at timestamptz);
-- RLS: toda tabela com tenant_id => policy (tenant_id = auth.jwt()->>'tenant_id'); leitura pública só de tenants/products/categories/zones da loja ativa.
```

## Features: registro automático

Cada feature mora em `src/features/<nome>/` e exporta **default** um manifesto:

```ts
import { defineFeature } from '../types'
export default defineFeature({
  name: 'menu-admin',
  routes: [{ path: '/admin/menu', component: () => import('./MenuView.vue'),
             meta: { title: 'Cardápio', layout: 'admin', roles: ['owner'] } }],
  nav: [{ area: 'admin', label: 'Cardápio', to: '/admin/menu', roles: ['owner', 'staff'], order: 10 }],
})
```

- `registry.ts` usa `import.meta.glob('./*/index.ts', { eager: true })`; o router agrega `featureRoutes`. Criar a pasta basta.
- Rotas usam **path absoluto**. `meta.layout` escolhe o layout (`default`|`store`|`admin`|`platform`|`blank`).
- Layout `admin` exige `owner|staff|superadmin` e `platform` exige `superadmin` **por padrão**; `meta.roles` refina.
  Sem sessão → `/login?redirect=...`; papel insuficiente → `/forbidden`.
- Vitrine: `/:slug/...` com `meta.layout = 'store'` valida a loja no guard (inexistente → not-found).
  Itens de nav com `:slug` (ex.: `/:slug/carrinho`) aparecem no `StoreLayout`; sem `:slug`, na navbar global.

## Convenções para os agentes

1. **Só edite sua pasta** `src/features/<nome>/` (views, componentes, stores Pinia, testes `*.test.ts` ao lado do código).
   Mude `contracts.ts`, `domain/` ou o mock do seu serviço (`TODO(agent-N)`) apenas se estritamente necessário, de forma
   **aditiva** (novos métodos/campos opcionais) e documentada.
2. Acesse dados **somente** via `services` (nunca `localStorage` direto). Escopo sempre por `tenantId`.
3. Dinheiro em centavos; exiba com `formatBRL`. Datas ISO; exiba com `formatDate/formatDateTime`.
4. Reuse `@/components/ui`, `@/composables`, `@/utils`, tokens de `styles.css` (sem cores hardcoded). Acessibilidade: labels,
   foco visível, `role`/`aria-*`, respeitar `prefers-reduced-motion`.
5. Sem scripts inline e sem novas dependências pesadas; se precisar de host externo, ajuste a CSP em `vercel.json`
   (agente `launch` coordena).
6. Antes de entregar: `yarn lint && yarn typecheck && yarn test:run && yarn build`.
7. Stores em `src/features/<nome>/stores/`; nomes de store prefixados pela feature (`useStorefrontCartStore`) para evitar colisão.

| Agente | Feature | Serviços |
| --- | --- | --- |
| 1 | `auth` | auth, tenants |
| 2 | `menu-admin` | menu |
| 3 | `storefront` | tenants, menu, coupons, orders |
| 4 | `payments` | payments, orders |
| 5 | `delivery` | delivery, tenants |
| 6 | `kitchen` | orders, notifications |
| 7 | `tracking` | orders, notifications, delivery |
| 8 | `promos-reports` | coupons, reports |
| 9 | `billing-platform` | billing, tenants, reports |
| 10 | `launch` | consent, analytics, errors, tenants |
