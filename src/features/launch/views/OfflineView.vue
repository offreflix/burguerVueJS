<template>
  <StatusView
    title="Você está offline"
    description="Sem conexão no momento. Verifique sua internet e tente novamente."
    retry
  />
</template>
<script setup lang="ts">
import StatusView from './StatusView.vue'
</script>
