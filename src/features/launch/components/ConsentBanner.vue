<template>
  <section v-if="visible" class="banner" role="region" aria-labelledby="consent-title">
    <div class="text">
      <h2 id="consent-title">Sua privacidade</h2>
      <p>
        Usamos armazenamento local essencial para o app funcionar e, com a sua permissão, medições
        anônimas de uso. Veja a <RouterLink to="/cookies">política de cookies</RouterLink> e a
        <RouterLink to="/privacidade">política de privacidade</RouterLink>.
      </p>
      <fieldset v-if="custom" class="opts">
        <legend class="sr">Preferências de cookies</legend>
        <label><input type="checkbox" checked disabled /> Essenciais (sempre ativos)</label>
        <label><input v-model="analytics" type="checkbox" /> Estatísticas de uso</label>
        <label><input v-model="marketing" type="checkbox" /> Marketing</label>
      </fieldset>
    </div>
    <div class="actions">
      <UiButton variant="secondary" @click="store.rejectOptional()">Recusar opcionais</UiButton>
      <UiButton v-if="!custom" variant="ghost" @click="custom = true">Personalizar</UiButton>
      <UiButton v-else variant="secondary" @click="store.save({ analytics, marketing })"
        >Salvar escolhas</UiButton
      >
      <UiButton @click="store.acceptAll()">Aceitar todos</UiButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { UiButton } from '@/components/ui'
import { useLaunchConsentStore } from '../stores/consent'

const store = useLaunchConsentStore()
const custom = ref(false)
const analytics = ref(false)
const marketing = ref(false)
const visible = computed(() => store.loaded && !store.decided)

onMounted(() => void store.load())
</script>

<style scoped>
.banner {
  position: fixed;
  inset: auto 1rem 1rem 1rem;
  z-index: 90;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  max-width: 60rem;
  margin: 0 auto;
  padding: 1rem 1.25rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
  color: var(--foreground);
  box-shadow: 0 8px 32px color-mix(in oklch, var(--foreground) 18%, transparent);
}
.text {
  flex: 1 1 22rem;
  font-size: 0.875rem;
}
h2 {
  font-size: 1rem;
  margin-bottom: 0.25rem;
}
a {
  color: var(--primary);
  text-decoration: underline;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.opts {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;
  border: 0;
  padding: 0;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
