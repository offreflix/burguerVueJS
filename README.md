# Make Your Burger

App de pedidos de hambúrguer em Vue 3 (`<script setup lang="ts">`) + TypeScript + Vite, com json-server como API fake.

## Como rodar

```
yarn install
yarn backend   # API em http://localhost:3000
yarn dev       # app em http://localhost:5173
```

## Build de produção

```
yarn build
yarn preview
```

## Qualidade de código

```
yarn lint        # ESLint (flat config, eslint-plugin-vue + typescript-eslint)
yarn format      # Prettier (escreve as alterações)
yarn typecheck   # vue-tsc --build
```

`yarn build` executa o `typecheck` antes do `vite build`. Os tipos de domínio ficam em `src/types`.

## Configuração

A URL da API vem de `VITE_API_URL` (veja `.env.example`; padrão `http://localhost:3000`).

## Estrutura

- `src/services/api.ts`: camada única de acesso à API (checa `res.ok`, erros tratados)
- `src/stores/`: stores Pinia (`ingredients`, `burgers`, `message`)
