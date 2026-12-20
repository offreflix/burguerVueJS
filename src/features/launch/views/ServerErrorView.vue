<template>
  <StatusView
    title="Erro inesperado (500)"
    description="Tivemos um problema do nosso lado. Já fomos avisados."
    retry
  />
</template>
<script setup lang="ts">
import StatusView from './StatusView.vue'
</script>
