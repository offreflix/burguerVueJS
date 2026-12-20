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
