<template>
  <footer class="footer">
    <span class="eyebrow">Estação espacial</span>
    <p>Make Your Burger &copy; {{ new Date().getFullYear() }}</p>
  </footer>
</template>

<script setup lang="ts"></script>

<style scoped>
.footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding: 2rem 1.5rem;
  border-top: 1px solid color-mix(in oklch, var(--border) 60%, transparent);
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
</style>
