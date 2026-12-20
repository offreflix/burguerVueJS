# Lançamento e conformidade (`launch`)

Entregue (mock-first):

- **Landing** `/inicio` (hero, benefícios, como funciona, preços via `BillingService`, FAQ, CTA -> `ONBOARDING_PATH` em `constants.ts`).
- **SEO por rota**: `composables/useHead.ts` (title/description/OG/canonical/robots). Sem JSON-LD (evita script; CSP).
- **Legal**: `/termos`, `/privacidade`, `/cookies` (textos-modelo em `legal.ts`, marcados "revisar com advogado").
- **LGPD**: `components/ConsentBanner.vue` + `stores/consent.ts` (ConsentService); `/privacidade/meus-dados` exporta JSON e exclui dados.
- **PWA**: `public/sw.js` (shell + assets + fallback `offline.html`), registro só em PROD (`pwa/register.ts`).
- **Observabilidade**: `observability/` — adaptadores Plausible (fetch) e HTTP de erros, analytics condicionado a consentimento,
  dedupe, captura global (Vue/window/unhandledrejection/router), `ErrorBoundary`, páginas `/erro` e `/offline`.
  Ligados por `setupObservability` em `src/main.ts`; `ErrorBoundary` e `ConsentBanner` em `src/App.vue`.
- **E2E**: `e2e/` + `playwright.config.ts` (`yarn build && yarn e2e`; job manual no CI).

Docs: `docs/DEPLOY.md`, `docs/BACKEND.md`.
