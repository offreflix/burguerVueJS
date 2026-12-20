<template>
  <section ref="root" class="kitchen" :class="{ kitchenMode }" aria-labelledby="k-title">
    <header class="head">
      <div class="titleRow">
        <h1 id="k-title">Pedidos</h1>
        <UiBadge v-if="board.newCount.value" tone="primary"
          >{{ board.newCount.value }} novo(s)</UiBadge
        >
        <UiBadge v-if="board.lateCount.value" tone="danger"
          >{{ board.lateCount.value }} atrasado(s)</UiBadge
        >
        <span class="muted">{{ board.activeCount.value }} em andamento</span>
      </div>
      <div class="tools">
        <UiButton
          variant="secondary"
          size="sm"
          :aria-pressed="alert.enabled.value"
          @click="alert.toggle()"
        >
          {{ alert.enabled.value ? '🔔 Som ligado' : '🔕 Som mudo' }}
        </UiButton>
        <UiButton
          variant="secondary"
          size="sm"
          :aria-pressed="kitchenMode"
          @click="toggleKitchenMode"
        >
          {{ kitchenMode ? 'Sair do modo cozinha' : 'Modo cozinha' }}
        </UiButton>
      </div>
    </header>

    <p v-if="alert.enabled.value && alert.blocked.value" class="warnBar" role="status">
      O navegador bloqueou o som.
      <UiButton size="sm" variant="secondary" @click="alert.enable()">Clique para ativar</UiButton>
    </p>
    <p class="sr-only" role="status" aria-live="polite">{{ announce }}</p>

    <div class="filters">
      <label class="field">
        <span class="sr-only">Buscar pedido</span>
        <input
          v-model="query"
          type="search"
          class="control"
          placeholder="Buscar por nº, cliente, telefone ou item"
          autocomplete="off"
        />
      </label>
      <label class="field">
        <span class="sr-only">Tipo de pedido</span>
        <select v-model="type" class="control">
          <option value="">Entrega e retirada</option>
          <option value="delivery">Só entrega</option>
          <option value="pickup">Só retirada</option>
        </select>
      </label>
      <div class="tabs" role="group" aria-label="Visão">
        <UiButton
          size="sm"
          :variant="tab === 'active' ? 'primary' : 'secondary'"
          :aria-pressed="tab === 'active'"
          @click="tab = 'active'"
        >
          Em andamento
        </UiButton>
        <UiButton
          size="sm"
          :variant="tab === 'history' ? 'primary' : 'secondary'"
          :aria-pressed="tab === 'history'"
          @click="tab = 'history'"
        >
          Histórico
        </UiButton>
      </div>
    </div>

    <p v-if="board.actionError.value" class="errBar" role="alert">{{ board.actionError.value }}</p>

    <div v-if="!tenantId" class="state">
      <UiEmptyState
        title="Sem loja associada"
        description="Entre com uma conta de lojista para ver os pedidos."
      />
    </div>
    <div
      v-else-if="board.loading.value && !board.orders.value.length"
      class="state"
      role="status"
      aria-busy="true"
    >
      <UiSpinner label="Carregando pedidos" />
    </div>
    <div v-else-if="board.error.value && !board.orders.value.length" class="state" role="alert">
      <p>{{ board.error.value }}</p>
      <UiButton variant="secondary" @click="board.reload()">Tentar de novo</UiButton>
    </div>

    <div v-else-if="tab === 'active'" class="board">
      <section v-for="s in activeColumns" :key="s" class="col" :aria-labelledby="`col-${s}`">
        <h2 :id="`col-${s}`" class="colTitle">
          {{ statusLabel(s) }} <span class="count">{{ groups[s].length }}</span>
        </h2>
        <ul class="cards">
          <li v-for="o in groups[s]" :key="o.id">
            <OrderCard
              :order="o"
              :now="board.now.value"
              :busy="board.busyId.value === o.id"
              @open="selected = $event"
              @print="print"
              @advance="board.advance"
            />
          </li>
        </ul>
        <p v-if="!groups[s].length" class="muted empty">Nenhum pedido.</p>
      </section>
    </div>

    <div v-else class="history">
      <p v-if="!finished.length" class="muted">Nenhum pedido finalizado ainda.</p>
      <ul class="cards grid">
        <li v-for="o in finished" :key="o.id">
          <OrderCard
            :order="o"
            :now="board.now.value"
            @open="selected = $event"
            @print="print"
            @advance="board.advance"
          />
        </li>
      </ul>
    </div>

    <OrderDetailsModal
      :order="selectedLive"
      :busy="!!board.busyId.value"
      @close="selected = null"
      @print="print"
      @cancel="onCancel"
    />
    <ComandaPrint :order="printing" />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Order, OrderStatus } from '@/domain'
import { UiBadge, UiButton, UiEmptyState, UiSpinner } from '@/components/ui'
import { useSessionStore } from '@/stores/session'
import ComandaPrint from './ComandaPrint.vue'
import OrderCard from './OrderCard.vue'
import OrderDetailsModal from './OrderDetailsModal.vue'
import { filterOrders, groupByStatus, statusLabel } from './kitchenLogic'
import { useOrderAlert } from './orderAlert'
import { useKitchenBoard } from './useKitchenBoard'

const session = useSessionStore()
const tenantId = computed(() => session.tenantId)
const actor = computed(() => session.user?.id)

const alert = useOrderAlert()
const announce = ref('')

const board = useKitchenBoard({
  tenantId,
  actor,
  onNewOrder: (o) => {
    announce.value = `Novo pedido número ${o.number}`
    void alert.beep()
  },
})

const query = ref('')
const type = ref<'' | 'delivery' | 'pickup'>('')
const tab = ref<'active' | 'history'>('active')
const selected = ref<Order | null>(null)
const printing = ref<Order | null>(null)
const root = ref<HTMLElement | null>(null)
const kitchenMode = ref(false)

const filtered = computed(() =>
  filterOrders(board.orders.value, { query: query.value, type: type.value }),
)
const groups = computed(() => groupByStatus(filtered.value))

const activeColumns = computed<OrderStatus[]>(() => {
  const cols: OrderStatus[] = ['received', 'preparing', 'ready', 'out_for_delivery']
  return groups.value.pending_payment.length ? ['pending_payment', ...cols] : cols
})
const finished = computed(() =>
  [...groups.value.delivered, ...groups.value.cancelled].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  ),
)
// O modal sempre mostra a versão mais recente do pedido (tempo real).
const selectedLive = computed(
  () => board.orders.value.find((o) => o.id === selected.value?.id) ?? null,
)

async function onCancel(order: Order, reason: string) {
  if (await board.cancel(order, reason)) selected.value = null
}

async function print(order: Order) {
  printing.value = order
  await nextTick()
  window.print()
}

function onFullscreenChange() {
  if (!document.fullscreenElement) kitchenMode.value = false
}

async function toggleKitchenMode() {
  kitchenMode.value = !kitchenMode.value
  try {
    if (kitchenMode.value) await root.value?.requestFullscreen?.()
    else if (document.fullscreenElement) await document.exitFullscreen()
  } catch {
    /* tela cheia indisponível: o layout "cozinha" continua valendo */
  }
}

function onGesture() {
  if (alert.enabled.value) alert.unlockOnGesture()
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  window.addEventListener('pointerdown', onGesture, { once: true })
  window.addEventListener('afterprint', clearPrint)
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  window.removeEventListener('pointerdown', onGesture)
  window.removeEventListener('afterprint', clearPrint)
})
function clearPrint() {
  printing.value = null
}
</script>

<style scoped>
.kitchen {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
  background: var(--background);
}
.kitchenMode {
  position: fixed;
  inset: 0;
  z-index: 50;
  overflow: auto;
  font-size: 1.125rem;
}
.head,
.titleRow,
.tools,
.filters {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.head {
  justify-content: space-between;
}
.field {
  flex: 1 1 14rem;
}
.tabs {
  display: flex;
  gap: 0.25rem;
}
.muted {
  color: var(--muted-foreground);
}
.warnBar,
.errBar {
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius);
  border: 1px solid var(--warning);
}
.errBar {
  border-color: var(--destructive);
  color: var(--destructive);
}
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1rem;
  gap: 0.75rem;
}
.board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(17rem, 1fr);
  gap: 0.75rem;
  overflow-x: auto;
  align-items: start;
  padding-bottom: 0.5rem;
}
@media (max-width: 640px) {
  .kitchen {
    padding: 0.5rem 0;
  }
  .board {
    grid-auto-columns: 85vw;
    scroll-snap-type: x mandatory;
    scroll-padding-inline: 0.5rem;
    overscroll-behavior-x: contain;
  }
  .col {
    scroll-snap-align: center;
  }
  .tabs {
    width: 100%;
  }
  .tabs > * {
    flex: 1;
  }
  .cards.grid {
    grid-template-columns: 1fr;
  }
}
.col {
  background: var(--muted);
  border-radius: var(--radius);
  padding: 0.5rem;
  min-height: 8rem;
}
.colTitle {
  font-size: 0.9375rem;
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0.25rem 0.5rem;
}
.count {
  font-family: var(--font-mono);
}
.cards {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.cards.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
}
.empty {
  padding: 0.5rem;
  font-size: 0.875rem;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
