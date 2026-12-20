<template>
  <AppNavbar :logo="logoSrc" :alt="appName" />
  <router-view />
  <AppFooter />
</template>

<script setup lang="ts">
import AppNavbar from './components/AppNavbar.vue'
import AppFooter from './components/AppFooter.vue'

const logoSrc = '/img/logo.png'
const appName = 'Make Your Burger'
</script>

<style>
* {
  font-family: 'Helvetica';
  padding: 0;
  margin: 0;
  box-sizing: border-box;
}

.mainContainer {
  margin: 50px;
  min-height: 250px;
}

@media (max-width: 700px) {
  .mainContainer {
    margin: 20px 16px;
  }
}

h1 {
  text-align: center;
  font-size: 42px;
  margin-bottom: 30px;
  color: #222;
}
</style>
