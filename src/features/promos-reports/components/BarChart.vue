<template>
  <figure class="chart">
    <figcaption class="cap">
      <span class="capTitle">{{ title }}</span>
      <button
        type="button"
        class="toggle"
        :aria-pressed="showTable"
        @click="showTable = !showTable"
      >
        {{ showTable ? 'Ver gráfico' : 'Ver tabela' }}
      </button>
    </figcaption>

    <div
      v-if="showTable"
      class="tableWrap"
      tabindex="0"
      role="region"
      :aria-label="`Tabela: ${title}`"
    >
      <table>
        <caption class="sr">
          {{
            title
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ labelHeader }}</th>
            <th scope="col" class="num">{{ valueHeader }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in bars" :key="b.key">
            <th scope="row">{{ b.label }}</th>
            <td class="num">{{ format(b.value) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <svg
      v-else
      class="svg"
      :viewBox="`0 0 ${W} ${H}`"
      role="img"
      :aria-label="`${title}. ${summary}`"
      preserveAspectRatio="none"
    >
      <g class="grid" aria-hidden="true">
        <line v-for="t in ticks" :key="t.y" :x1="PAD_L" :x2="W - 4" :y1="t.y" :y2="t.y" />
        <text v-for="t in ticks" :key="`l${t.y}`" :x="PAD_L - 6" :y="t.y + 4" text-anchor="end">
          {{ tickFormat(t.value) }}
        </text>
      </g>
      <g aria-hidden="true">
        <rect
          v-for="(b, i) in bars"
          :key="b.key"
          class="bar"
          :x="PAD_L + i * step + gap / 2"
          :y="y(b.value)"
          :width="barW"
          :height="Math.max(0, base - y(b.value))"
          rx="2"
        >
          <title>{{ b.label }}: {{ format(b.value) }}</title>
        </rect>
        <text
          v-for="(b, i) in bars"
          v-show="i % labelEvery === 0"
          :key="`x${b.key}`"
          class="xl"
          :x="PAD_L + i * step + step / 2"
          :y="H - 8"
          text-anchor="middle"
        >
          {{ b.short ?? b.label }}
        </text>
      </g>
    </svg>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

export interface Bar {
  key: string
  label: string
  /** Rótulo curto no eixo X. */
  short?: string
  value: number
}

const props = withDefaults(
  defineProps<{
    title: string
    bars: Bar[]
    format?: (n: number) => string
    /** Formato dos valores do eixo Y (compacto). */
    tickFormat?: (n: number) => string
    labelHeader?: string
    valueHeader?: string
  }>(),
  {
    format: (n: number) => String(n),
    tickFormat: (n: number) => String(Math.round(n)),
    labelHeader: 'Item',
    valueHeader: 'Valor',
  },
)

const showTable = ref(false)
const W = 640
const H = 220
const PAD_L = 52
const PAD_T = 10
const base = H - 28

const max = computed(() => Math.max(1, ...props.bars.map((b) => b.value)))
const step = computed(() => (W - PAD_L - 4) / Math.max(1, props.bars.length))
const gap = computed(() => Math.min(8, step.value * 0.25))
const barW = computed(() => Math.max(1, step.value - gap.value))
const labelEvery = computed(() => Math.max(1, Math.ceil(props.bars.length / 12)))
const y = (v: number) => base - (v / max.value) * (base - PAD_T)
const ticks = computed(() =>
  [0, 0.5, 1].map((f) => ({ value: max.value * f, y: y(max.value * f) })),
)
const summary = computed(() => {
  if (!props.bars.length) return 'Sem dados.'
  const top = props.bars.reduce((a, b) => (b.value > a.value ? b : a))
  return `${props.bars.length} pontos; maior valor ${props.format(top.value)} em ${top.label}. Use "Ver tabela" para os valores.`
})
</script>

<style scoped>
.chart {
  display: grid;
  gap: 0.5rem;
}
.cap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.capTitle {
  font-family: var(--font-heading);
  font-weight: 600;
}
.toggle {
  border: 1px solid var(--border);
  background: var(--secondary);
  color: var(--foreground);
  border-radius: 9999px;
  padding: 0.125rem 0.75rem;
  font-size: 0.8125rem;
}
.toggle:focus-visible,
.tableWrap:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.svg {
  width: 100%;
  height: auto;
  max-height: 16rem;
}
.grid line {
  stroke: var(--border);
  stroke-width: 1;
}
.grid text,
.xl {
  fill: var(--muted-foreground);
  font-size: 11px;
  font-family: var(--font-mono);
}
.bar {
  fill: var(--primary);
}
.bar:hover {
  opacity: 0.8;
}
.tableWrap {
  max-height: 16rem;
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
th,
td {
  padding: 0.375rem 0.5rem;
  border-bottom: 1px solid var(--border);
  text-align: left;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
