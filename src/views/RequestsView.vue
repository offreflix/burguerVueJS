<template>
  <div class="mainContainer">
    <div class="dot-grid" aria-hidden="true"></div>
    <header class="page-header enter">
      <span class="eyebrow">Cozinha</span>
      <h1>Pedidos</h1>
      <p>Acompanhe os pedidos, atualize o status de cada um ou cancele quando necessário.</p>
    </header>
    <OrdersDashboard />
  </div>
</template>

<script setup lang="ts">
import OrdersDashboard from '../components/OrdersDashboard.vue'
</script>
