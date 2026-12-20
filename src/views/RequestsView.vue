<template>
  <p class="redirect" role="status">Redirecionando para o painel de pedidos…</p>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

// Rota legada: o painel de pedidos agora vive em /admin/orders (feature `kitchen`, via OrderService).
void useRouter().replace('/admin/orders')
</script>
