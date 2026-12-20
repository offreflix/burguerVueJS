<template>
  <section class="forbidden">
    <h1>Acesso negado</h1>
    <p>Você não tem permissão para acessar esta página.</p>
    <RouterLink :to="{ name: 'home' }">Voltar para o início</RouterLink>
  </section>
</template>

<style scoped>
.forbidden {
  text-align: center;
  padding: 4rem 1rem;
}
</style>
