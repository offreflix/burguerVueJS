# Deploy e go-live (Vercel + Supabase)

Hoje o app roda 100% mock (localStorage). Este guia cobre publicar o front e, depois, ligar o backend
(veja `docs/BACKEND.md`).

## 1. Front na Vercel
1. Importe o repositório; framework **Vite** (`vercel.json` já define build `yarn build` e saída `dist`).
2. Variáveis (Project Settings > Environment Variables). Todas `VITE_*` são **públicas**:

| Variável | Uso |
| --- | --- |
| `VITE_API_MODE` | `mock` (padrão) ou `http` |
| `VITE_API_URL` | URL da API (modo `http`) |
| `VITE_PUBLIC_URL` | domínio público (canonical/OG), ex. `https://burguer.app` |
| `VITE_PLAUSIBLE_DOMAIN` / `VITE_PLAUSIBLE_HOST` | analytics sem cookies (opcional) |
| `VITE_ERROR_ENDPOINT` / `VITE_RELEASE` | coleta de erros (opcional) |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | só com RLS ativo |

3. **Nunca** coloque `service_role`, segredos de gateway ou de webhook em `VITE_*`; ficam só no backend/Edge Functions.
4. Domínio: Settings > Domains; aponte `A 76.76.21.21` (apex) ou `CNAME cname.vercel-dns.com` (www). HTTPS é automático.
5. Atualize `public/robots.txt` e `public/sitemap.xml` (hoje apontam para `https://burguer.app`).
6. CSP/headers vivem em `vercel.json`. Ao adicionar hosts (API, Supabase, Plausible, endpoint de erros) inclua-os em
   `connect-src`. Sem scripts inline além do hash do tema em `index.html` — se editar aquele script, recalcule o `sha256`.
7. Service worker (`public/sw.js`): troque `VERSION` quando o shell mudar. Só registra em produção.

## 2. Supabase
1. Crie o projeto (região `sa-east-1`). Aplique o SQL de `docs/BACKEND.md` como migrations (`supabase db push`).
2. Auth: habilite e-mail/senha, defina Site URL e Redirect URLs (domínio + previews).
3. Preencha o claim `tenant_id` no JWT (Auth Hook) — as policies de RLS dependem dele.
4. Storage: bucket `uploads` (imagens de produto), leitura pública, escrita por tenant.
5. Edge Functions para webhooks de pagamento/cobrança (verifique assinatura); segredos via `supabase secrets set`.
6. **Backups:** ative PITR (plano Pro) ou `pg_dump` agendado; teste a restauração antes do go-live.

## 3. LGPD
- Páginas `/termos`, `/privacidade`, `/cookies` são **modelos**: revise com advogado e preencha controlador/DPO em
  `src/features/launch/constants.ts` e `legal.ts`.
- Banner de consentimento registra no `ConsentService` (append-only); troque o mock pelo endpoint `/consents`.
- Direitos do titular: `/privacidade/meus-dados` (exportar JSON / excluir) -> `GET /users/:id/export`, `DELETE /users/:id`.
- Defina prazos de retenção, lista de operadores (Vercel, Supabase, gateway) e canal do encarregado.

## 4. Checklist de go-live
- [ ] `yarn lint && yarn typecheck && yarn test:run && yarn build` verdes; `yarn e2e` verde (manual no CI).
- [ ] Domínio + HTTPS + redirecionamento www/apex; sitemap/robots corretos.
- [ ] Variáveis de produção configuradas; nenhum segredo em `VITE_*`.
- [ ] RLS ativo em todas as tabelas; teste de acesso cruzado entre lojas.
- [ ] Totais de pedido, cupom, plano e transições de status revalidados no servidor.
- [ ] Webhooks de pagamento com verificação de assinatura e idempotência.
- [ ] Backups + restauração testada; alertas de erro (Sentry/endpoint) funcionando.
- [ ] Textos legais revisados; DPO/contato publicados; banner de consentimento validado.
- [ ] Lighthouse (PWA, a11y, SEO) revisado; ícones/manifest ok; offline fallback testado.
- [ ] Remover contas demo e `simulate` de pagamento; senhas demo não existem no backend real.
- [ ] Plano de rollback (Vercel: promover deployment anterior) e página de status/suporte.
