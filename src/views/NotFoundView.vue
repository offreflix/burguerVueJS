<template>
  <section class="notFound">
    <h1>Página não encontrada</h1>
    <p>O endereço que você acessou não existe.</p>
    <RouterLink :to="{ name: 'home' }">Voltar para o início</RouterLink>
  </section>
</template>

<style scoped>
.notFound {
  text-align: center;
  padding: 4rem 1rem;
}
</style>
