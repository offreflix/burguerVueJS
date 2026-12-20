# Backend sugerido (Postgres/Supabase)

Consolida `docs/ARCHITECTURE.md`. Contratos: `src/services/contracts.ts`. Cada serviço mock vira um adaptador em
`src/services/http/` com **a mesma assinatura**. Dinheiro sempre em centavos (`int`). Datas `timestamptz` (ISO no JSON).

## 1. Esquema SQL

```sql
create extension if not exists pgcrypto;

create table plans (
  id uuid primary key default gen_random_uuid(), name text not null, price_cents int not null check (price_cents >= 0),
  yearly_price_cents int, interval text not null default 'month', description text, highlighted bool default false,
  features text[] default '{}', limits jsonb not null default '{}', active bool not null default true);

create table tenants (
  id uuid primary key default gen_random_uuid(), slug text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null, logo text, theme jsonb not null default '{}', hours jsonb not null default '[]',
  contact jsonb not null default '{}', plan_id uuid references plans, status text not null default 'trial',
  paused bool not null default false, created_at timestamptz not null default now());

-- Perfil de aplicação (1:1 com auth.users). tenant_id nulo para clientes finais e superadmin.
create table profiles (
  id uuid primary key references auth.users on delete cascade, tenant_id uuid references tenants,
  name text, email text not null, phone text,
  role text not null check (role in ('owner','staff','customer','superadmin')), created_at timestamptz default now());

create table categories (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  name text not null, "order" int default 0, active bool default true, hours jsonb);
create table products (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  category_id uuid references categories, name text not null, description text, price_cents int not null check (price_cents >= 0),
  image text, option_groups jsonb not null default '[]', available bool default true, "order" int default 0, builder bool default false);

create table orders (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  number int not null, status text not null, items jsonb not null, customer jsonb not null, delivery jsonb not null,
  payment jsonb not null, subtotal_cents int not null, delivery_fee_cents int not null default 0,
  discount_cents int not null default 0, total_cents int not null, coupon jsonb, notes text,
  history jsonb not null default '[]', created_at timestamptz default now(), updated_at timestamptz default now(),
  unique (tenant_id, number));
create index on orders (tenant_id, status, created_at desc);

create table payments (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  order_id uuid references orders, method text not null, status text not null, amount_cents int not null,
  provider_ref text unique, pix jsonb, created_at timestamptz default now(), paid_at timestamptz);
create table delivery_zones (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  name text, neighborhoods text[], zip_prefixes text[], fee_cents int not null, min_order_cents int default 0,
  eta_minutes int, active bool default true);
create table coupons (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  code text not null, type text not null, value int not null, min_order_cents int default 0, max_uses int,
  used_count int not null default 0, starts_at timestamptz, expires_at timestamptz, active bool default true,
  unique (tenant_id, code));
create table subscriptions (id uuid primary key default gen_random_uuid(), tenant_id uuid unique not null references tenants,
  plan_id uuid references plans, status text not null, current_period_end timestamptz, trial_ends_at timestamptz,
  cancel_at_period_end bool default false, provider_ref text);
create table invoices (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  subscription_id uuid references subscriptions, amount_cents int not null, status text not null,
  issued_at timestamptz, due_at timestamptz, paid_at timestamptz, provider_ref text);
create table notifications (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants,
  user_id uuid, type text, title text, body text, link text, read bool default false, created_at timestamptz default now());
create table consents (id uuid primary key default gen_random_uuid(), subject_id text not null, tenant_id uuid,
  kind text not null, granted bool not null, version text not null, at timestamptz not null default now());
-- consents é append-only: sem UPDATE/DELETE para clientes (exclusão só via função de privacidade).

-- Número sequencial por loja (evita corrida): use função com lock/contador por tenant.
create table order_counters (tenant_id uuid primary key references tenants, last int not null default 0);
create function next_order_number(t uuid) returns int language sql as $$
  insert into order_counters (tenant_id, last) values (t, 1)
  on conflict (tenant_id) do update set last = order_counters.last + 1 returning last $$;
```

## 2. RLS por tenant

```sql
-- tenant_id e role vêm do JWT (Auth Hook que injeta app_metadata).
create function auth_tenant() returns uuid language sql stable as
  $$ select nullif(auth.jwt() -> 'app_metadata' ->> 'tenant_id','')::uuid $$;
create function auth_role() returns text language sql stable as
  $$ select auth.jwt() -> 'app_metadata' ->> 'role' $$;

do $$ declare t text; begin
  foreach t in array array['categories','products','orders','payments','delivery_zones','coupons',
                           'subscriptions','invoices','notifications'] loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy tenant_isolation on %I for all
      using (tenant_id = auth_tenant() or auth_role() = 'superadmin')
      with check (tenant_id = auth_tenant() or auth_role() = 'superadmin')$p$, t);
  end loop; end $$;

-- Leitura pública da vitrine (somente lojas ativas).
alter table tenants enable row level security;
create policy public_read on tenants for select using (status in ('trial','active') and not paused);
create policy owner_write on tenants for update using (id = auth_tenant() and auth_role() = 'owner');
create policy public_read on categories for select using (active);
create policy public_read on products for select using (available);
create policy public_read on delivery_zones for select using (active);
create policy public_read on plans for select using (active);

-- Cliente final vê só os próprios pedidos.
create policy customer_own on orders for select using ((customer ->> 'userId')::uuid = auth.uid());
-- Pedidos são criados por RPC/Edge Function (recalcula totais), nunca por insert direto do cliente.

alter table profiles enable row level security;
create policy self on profiles for select using (id = auth.uid() or tenant_id = auth_tenant());
alter table consents enable row level security;
create policy own_insert on consents for insert with check (subject_id = auth.uid()::text or subject_id like 'anon-%');
create policy own_read on consents for select using (subject_id = auth.uid()::text);
```

## 3. API por serviço

Endpoints REST (tabela completa em `ARCHITECTURE.md`). Em Supabase, leituras simples podem usar PostgREST direto;
operações com regra de negócio viram **RPC/Edge Function**:

| Serviço | Implementação sugerida |
| --- | --- |
| auth | Supabase Auth (`signInWithPassword`, `signUp`, `resetPasswordForEmail`); `onSessionChange` = `onAuthStateChange`; convite de staff por Edge Function (admin API) |
| tenants | PostgREST + RPC `create_tenant` (cria tenant, profile owner, subscription trial) ; `slug-available` = RPC |
| menu | PostgREST (categories/products) + Storage para imagens; Realtime em `products` |
| orders | RPC `create_order(tenant, payload)`: valida disponibilidade, recalcula subtotal/frete/cupom, gera `number`, grava `history`. `PATCH status` valida `ORDER_TRANSITIONS`. Realtime em `orders` |
| payments | Edge Function cria cobrança Pix no gateway; webhook confirma (`paid`) e atualiza o pedido. `simulate` não existe em produção |
| delivery | `GET /cep/:cep` (ViaCEP via Edge Function, cache); RPC `quote` aplica zona/mínimo |
| coupons | RPC `validate_coupon` e `redeem_coupon` (incrementa `used_count` atomicamente) |
| reports | Views/RPC agregadas por período; `platform_summary` só superadmin |
| billing | Provedor de assinatura (ex.: Stripe/Asaas) + webhook; `subscriptions`/`invoices` espelham o provedor |
| notifications | Tabela + Realtime; triggers em mudança de status |
| consent | Insert append-only; `export_user_data(uid)` e `delete_user_data(uid)` (SECURITY DEFINER, anonimiza pedidos) |
| analytics/errors | Plausible (Events API) e endpoint de erros; ambos já têm adaptadores em `src/features/launch/observability` |

## 4. Webhooks
- `POST /webhooks/<gateway>`: verificar assinatura HMAC com segredo do servidor; **idempotência** por `provider_ref`
  (tabela `webhook_events(id, provider_ref unique, payload, processed_at)`); responder 2xx rápido e processar em fila.
- Eventos: `payment.paid`, `payment.failed`, `payment.refunded` -> `payments` + `orders.payment`;
  `invoice.paid`, `invoice.payment_failed`, `subscription.canceled` -> `subscriptions`/`invoices` (tenant `suspended` após carência).
- Reconcilie periodicamente (job) pedidos `pending` com o gateway.

## 5. Regras que o servidor DEVE reaplicar
Totais do pedido, `ORDER_TRANSITIONS`, validação de cupom/horário/zona, limites do plano, isolamento por tenant,
número sequencial por loja, permissões por papel e rate limiting em login/criação de pedido.
