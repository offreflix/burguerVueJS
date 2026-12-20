# Make Your Burger

App de pedidos de hambúrguer em Vue 3 (`<script setup>`) + Vite + Pinia. Funciona 100% no navegador, sem backend: os pedidos ficam salvos no `localStorage`.

## Como rodar
```
yarn install
yarn dev       # http://localhost:5173
yarn build
yarn preview
```

## Estrutura
- `src/services/api.js`: camada de dados (localStorage, mesma interface assíncrona de uma API)
- `src/data/seed.js`: ingredientes, status e pedidos de exemplo
- `src/stores/`: stores Pinia (`ingredients`, `burgers`, `message`)
