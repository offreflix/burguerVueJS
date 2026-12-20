<template>
  <main class="bp-page">
    <header>
      <span class="bp-eyebrow">Primeiros passos</span>
      <h1>Deixe sua loja pronta para vender</h1>
      <p class="bp-muted">O progresso é calculado a partir dos seus dados reais.</p>
    </header>

    <p v-if="!tenantId" class="bp-notice" role="status">Nenhuma loja selecionada.</p>
    <UiSpinner v-else-if="loading && !steps.length" label="Carregando checklist" />
    <p v-else-if="error" class="bp-error" role="alert">{{ error }}</p>

    <template v-else-if="progress">
      <section class="bp-card" aria-labelledby="prog">
        <h2 id="prog">{{ progress.done }} de {{ progress.total }} concluídos</h2>
        <div
          class="track"
          role="progressbar"
          aria-labelledby="prog"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progress.percent"
        >
          <div class="fill" :style="{ width: `${progress.percent}%` }" />
        </div>
        <p v-if="progress.complete" class="bp-notice" role="status">
          Tudo pronto! Sua loja está configurada.
        </p>
      </section>

      <ol class="steps">
        <li v-for="(s, i) in steps" :key="s.id" class="bp-card" :class="{ done: s.done }">
          <div class="bp-row bp-spread">
            <h2>
              <span class="mark" aria-hidden="true">{{ s.done ? '✓' : i + 1 }}</span>
              {{ s.title }}
              <span class="sr">{{ s.done ? '(concluído)' : '(pendente)' }}</span>
            </h2>
            <UiBadge :tone="s.done ? 'success' : 'neutral'">{{
              s.done ? 'Concluído' : 'Pendente'
            }}</UiBadge>
          </div>
          <p class="bp-muted">{{ s.description }}</p>
          <div class="bp-row">
            <UiButton v-if="s.id === 'publish'" :disabled="s.done" @click="publish">
              {{ s.done ? 'Loja publicada' : 'Publicar loja' }}
            </UiButton>
            <template v-else>
              <UiButton :to="s.to" variant="secondary" size="sm">{{
                s.done ? 'Revisar' : 'Configurar'
              }}</UiButton>
              <UiButton
                v-if="!s.derived || (s.id === 'delivery' && !s.done)"
                size="sm"
                variant="ghost"
                @click="mark(s.id, !s.done)"
              >
                {{
                  s.done
                    ? 'Desmarcar'
                    : s.id === 'delivery'
                      ? 'Só retirada (marcar)'
                      : 'Marcar como feito'
                }}
              </UiButton>
            </template>
          </div>
        </li>
      </ol>
      <UiButton variant="ghost" size="sm" @click="refresh">Atualizar progresso</UiButton>
    </template>
  </main>
</template>

<script setup lang="ts">
import { UiBadge, UiButton, UiSpinner } from '@/components/ui'
import { useEffectiveTenantId } from '../composables'
import { useOnboarding } from '../useOnboarding'
import '../styles.css'

const tenantId = useEffectiveTenantId()
const { steps, progress, loading, error, refresh, mark, publish } = useOnboarding()
</script>

<style scoped>
.track {
  height: 0.75rem;
  border-radius: 9999px;
  background: var(--muted);
  overflow: hidden;
}
.fill {
  height: 100%;
  background: var(--success);
  transition: width 0.3s;
}
.steps {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.done {
  border-color: var(--success);
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  background: var(--muted);
  font-size: 0.8125rem;
  margin-right: 0.5rem;
}
.done .mark {
  background: var(--success);
  color: var(--background);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
