<template>
  <section>
    <header class="page-header">
      <span class="eyebrow">Painel</span>
      <h1>Olá, {{ session.user?.name ?? 'bem-vindo' }}</h1>
      <p>Casca do painel da loja. As features registram aqui suas páginas pelo menu lateral.</p>
    </header>
  </section>
</template>

<script setup lang="ts">
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
</script>
