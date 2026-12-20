# Make Your Burger

Aplicação web **100% frontend** para **montar e acompanhar pedidos de hambúrguer**. O cliente escolhe pão, carne e opcionais em um formulário; o atendimento acompanha os pedidos em um painel, atualiza o status de cada um ou cancela. Os dados ficam salvos localmente no navegador (`localStorage`), sem necessidade de servidor.

É um projeto de estudo/portfólio que demonstra uma SPA Vue 3 com roteamento, estado global em Pinia e camada de serviço isolada.

![Home com formulário preenchido](docs/screenshots/home.png)

## Evolução: SaaS multi-loja (mock-first)

O projeto está sendo evoluído para um **SaaS de hamburgueria multi-loja** (vitrine `/:slug`, painel `/admin`,
superadmin `/platform`). Tudo roda mockado em `localStorage`, atrás de contratos de serviço
(`src/services/contracts.ts`) — depois basta plugar o backend (`VITE_API_MODE=http`, ver `.env.example`).
Cada área nova vive em `src/features/<nome>/` e é registrada automaticamente. Veja **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**
(como o mock funciona, plug do backend, endpoints, SQL e convenções).

Contas demo (senha `demo123`): `owner@burguerstation.test`, `staff@burguerstation.test`, `admin@burguer.test`. Loja demo: `/burguer-station`.

## Utilidade

- Simula o fluxo de uma hamburgueria: **pedido do cliente → produção → entrega**.
- Serve de base para estudar CRUD completo, roteamento, stores e build com Vite.
- Funciona sem infraestrutura: basta instalar, rodar e abrir no navegador.

## Funcionalidades

### Home (`/`)

- Banner de apresentação.
- Formulário "Monte seu Burger": nome do cliente, pão, carne e opcionais (checkboxes).
- Ao enviar, cria o pedido com status inicial `Solicitado` e exibe mensagem com o número do pedido.
- Validação dos campos obrigatórios e limpeza do formulário após o envio.

### Pedidos (`/requests`)

- Tabela com todos os pedidos: número, cliente, pão, carne e opcionais.
- Seletor de **status** por pedido (`Solicitado`, `Em produção`, `Finalizado`).
- Botão **Cancelar** (remove o pedido, com confirmação).
- Mensagens de feedback temporárias (sucesso/erro).

![Painel de pedidos](docs/screenshots/pedidos.png)

### Mobile

<img src="docs/screenshots/home-mobile.png" alt="Home no mobile" width="240"> <img src="docs/screenshots/pedidos-mobile.png" alt="Pedidos no mobile" width="240">

## Stack

| Camada           | Tecnologia                                                             |
| ---------------- | ---------------------------------------------------------------------- |
| Framework        | Vue 3 (`<script setup>`)                                               |
| Build/dev server | Vite 6 + `@vitejs/plugin-vue`                                          |
| Estado           | Pinia (setup stores)                                                   |
| Rotas            | Vue Router 4                                                           |
| Persistência     | `localStorage` do navegador                                            |
| Gerenciador      | Yarn                                                                   |
| Visual           | CSS próprio com tokens oklch, tema claro/escuro e fontes `@fontsource` |

### Visual

O design segue o estilo do sbn-spacestation: tema claro e escuro (alternável no topo, respeita o tema do sistema), cor principal índigo, títulos em Space Grotesk, texto em IBM Plex Sans, rótulos em Geist Mono, fundo com grade de pontos, cartões arredondados com borda de acento, botões em pílula e animações suaves (desligadas com `prefers-reduced-motion`). Os tokens ficam em `src/assets/styles.css`.

## Arquitetura

```
.
├── docs/screenshots/       # imagens usadas neste README
├── public/                 # arquivos estáticos
├── index.html              # entrada do Vite
├── vite.config.ts          # plugin Vue + alias "@" -> src
└── src
    ├── main.ts             # cria app, Pinia e router
    ├── App.vue             # layout: Navbar + router-view + Footer
    ├── router/index.ts     # rotas "/" e "/requests"
    ├── views/              # Home.vue, Requests.vue (páginas)
    ├── components/         # Navbar, Banner, Footer, Message, BurgerForm, Dashboard
    ├── stores/             # burgers.ts, ingredients.ts, message.ts (Pinia)
    ├── data/               # ingredientes, status e pedidos de exemplo (seed)
    └── services/           # acesso aos dados via localStorage (isola a persistência dos componentes)
```

Fluxo de dados: **componente → store (Pinia) → service → dados**.

- `src/services/api.ts`: único ponto que sabe onde e como os dados são guardados (`localStorage`, chave `burguer:burgers`); stores e componentes não dependem disso. Os pedidos de exemplo vêm de `src/data/seed.ts`.
- `src/stores/`: `ingredients` (pães, carnes, opcionais, status), `burgers` (lista, criar, atualizar status, remover) e `message` (texto de feedback com temporizador).
- `src/components/`: componentes de apresentação; `BurgerForm` e `Dashboard` consomem as stores.

## Como rodar

Pré-requisitos: Node.js 18+ e Yarn.

```bash
yarn install
yarn dev        # http://localhost:5173
```

Build de produção e pré-visualização:

```bash
yarn build      # gera dist/
yarn preview    # serve o build localmente
```

> Como os pedidos ficam no `localStorage`, eles são locais a cada navegador/dispositivo.

<!-- TODO(Deploy): instruções de deploy (Vercel) e URL pública -->

## Qualidade de código

```
yarn lint        # ESLint (flat config, eslint-plugin-vue + typescript-eslint)
yarn format      # Prettier (escreve as alterações)
yarn typecheck   # vue-tsc --build
```

`yarn build` executa o `typecheck` antes do `vite build`. Os tipos de domínio ficam em `src/types`.

## Roadmap

- [x] Layout responsivo da tabela de Pedidos no mobile (cartões em telas estreitas).
- [ ] Testes (unitários com Vitest e e2e com Playwright).
- [ ] Lint/Prettier e TypeScript.
- [ ] Acessibilidade (labels, foco, `aria-live` nas mensagens).
- [ ] Exportar/importar pedidos (JSON) para levar os dados entre dispositivos.
- [ ] Atualizar ano do rodapé e extrair estilos globais.
