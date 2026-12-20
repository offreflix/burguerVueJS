<template>
  <Teleport to="body">
    <div v-if="order" class="comanda-print-host" aria-hidden="true">
      <div class="comanda">
        <h1>COMANDA #{{ order.number }}</h1>
        <p class="c">{{ order.delivery.type === 'delivery' ? 'ENTREGA' : 'RETIRADA' }}</p>
        <p>{{ formatDateTime(order.createdAt) }}</p>
        <hr />
        <p>
          <strong>{{ order.customer.name }}</strong>
        </p>
        <p>Tel: {{ order.customer.phone }}</p>
        <template v-if="order.delivery.type === 'delivery' && order.delivery.address">
          <p>
            {{ order.delivery.address.street }}, {{ order.delivery.address.number }}
            <span v-if="order.delivery.address.complement">
              - {{ order.delivery.address.complement }}</span
            >
          </p>
          <p>
            {{ order.delivery.address.neighborhood }} - {{ order.delivery.address.city }}/{{
              order.delivery.address.state
            }}
          </p>
        </template>
        <hr />
        <div v-for="(item, i) in order.items" :key="i" class="item">
          <p>
            <strong>{{ item.quantity }}x {{ item.name }}</strong>
            <span class="r">{{ formatBRL(item.unitPriceCents * item.quantity) }}</span>
          </p>
          <p v-for="o in item.options" :key="o.optionId" class="sub">+ {{ o.name }}</p>
          <p v-if="item.notes" class="sub">Obs: {{ item.notes }}</p>
        </div>
        <p v-if="order.notes">Obs do pedido: {{ order.notes }}</p>
        <hr />
        <p>
          Subtotal <span class="r">{{ formatBRL(order.totals.subtotalCents) }}</span>
        </p>
        <p v-if="order.totals.deliveryFeeCents">
          Entrega <span class="r">{{ formatBRL(order.totals.deliveryFeeCents) }}</span>
        </p>
        <p v-if="order.totals.discountCents">
          Desconto <span class="r">-{{ formatBRL(order.totals.discountCents) }}</span>
        </p>
        <p class="total">
          TOTAL <span class="r">{{ formatBRL(order.totals.totalCents) }}</span>
        </p>
        <p>
          Pagamento: {{ PAYMENT_LABEL[order.payment.method] ?? order.payment.method }}
          <span v-if="order.payment.changeForCents">
            (troco p/ {{ formatBRL(order.payment.changeForCents) }})
          </span>
        </p>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { Order } from '@/domain'
import { formatBRL, formatDateTime } from '@/utils/format'
import { PAYMENT_LABEL } from './kitchenLogic'

defineProps<{ order: Order | null }>()
</script>

<!-- Global de propósito: no print, escondemos o app e mostramos só a comanda (térmica 80 mm). -->
<style>
.comanda-print-host {
  display: none;
}
@media print {
  @page {
    size: 80mm auto;
    margin: 0;
  }
  body > *:not(.comanda-print-host) {
    display: none !important;
  }
  .comanda-print-host {
    display: block !important;
  }
  html,
  body {
    background: #fff !important;
  }
  .comanda {
    width: 72mm;
    padding: 4mm;
    color: #000;
    background: #fff;
    font-family: ui-monospace, 'Courier New', monospace;
    font-size: 11pt;
    line-height: 1.3;
  }
  .comanda h1 {
    font-size: 15pt;
    text-align: center;
    margin: 0 0 2mm;
  }
  .comanda p {
    margin: 0 0 1mm;
  }
  .comanda .c {
    text-align: center;
    font-weight: 700;
  }
  .comanda .r {
    float: right;
  }
  .comanda .sub {
    padding-left: 4mm;
    font-size: 10pt;
  }
  .comanda .total {
    font-size: 13pt;
    font-weight: 700;
  }
  .comanda hr {
    border: 0;
    border-top: 1px dashed #000;
    margin: 2mm 0;
  }
}
</style>
