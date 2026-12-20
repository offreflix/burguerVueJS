<template>
  <article class="legal">
    <p class="notice" role="note">{{ LEGAL_NOTICE }}</p>
    <h1>{{ doc.title }}</h1>
    <section v-for="s in doc.sections" :key="s.heading">
      <h2>{{ s.heading }}</h2>
      <p v-for="(p, i) in s.body" :key="i">{{ p }}</p>
    </section>
    <p><RouterLink to="/inicio">Voltar ao início</RouterLink></p>
  </article>
</template>

<script setup lang="ts">
import { useHead } from '../composables/useHead'
import { LEGAL_NOTICE, type LegalDoc } from '../legal'

const props = defineProps<{ doc: LegalDoc; path: string }>()
useHead(() => ({
  title: props.doc.title,
  description: props.doc.description,
  canonical: props.path,
}))
</script>

<style scoped>
.legal {
  max-width: 46rem;
  margin: 2rem auto;
  padding: 0 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.notice {
  padding: 0.75rem 1rem;
  border: 1px dashed var(--warning);
  border-radius: var(--radius);
  color: var(--warning);
  font-weight: 500;
}
h2 {
  margin-top: 1rem;
  font-size: 1.125rem;
}
a {
  color: var(--primary);
}
</style>
