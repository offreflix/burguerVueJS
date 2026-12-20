<template>
  <AppBanner />
  <div id="montar" class="mainContainer">
    <header class="page-header">
      <span class="eyebrow">Novo pedido</span>
      <h1>Monte seu Burger</h1>
      <p>Preencha os dados abaixo e envie o pedido para a cozinha.</p>
    </header>
    <BurgerOrderForm />
  </div>
</template>

<script setup lang="ts">
import AppBanner from '../components/AppBanner.vue'
import BurgerOrderForm from '../components/BurgerOrderForm.vue'
</script>
