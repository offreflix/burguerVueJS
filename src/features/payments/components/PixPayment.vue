<template>
  <section class="pix" aria-labelledby="pix-title">
    <h3 id="pix-title" class="title">Pague com Pix</h3>

    <template v-if="payment && payment.status === 'pending'">
      <figure class="qr">
        <svg
          :viewBox="`-2 -2 ${qr.size + 4} ${qr.size + 4}`"
          role="img"
          aria-label="QR code de demonstração (fictício, não escaneável)"
          shape-rendering="crispEdges"
        >
          <rect x="-2" y="-2" :width="qr.size + 4" :height="qr.size + 4" fill="#fff" />
          <path :d="qr.d" fill="#000" />
        </svg>
        <figcaption class="fake">QR FAKE (demo) — não escaneável</figcaption>
      </figure>

      <p class="amount">
        Valor: <strong>{{ formatBRL(payment.amountCents) }}</strong>
      </p>
      <p class="timer" role="timer" aria-live="off">
        Expira em <strong>{{ countdown }}</strong>
      </p>

      <label class="codeLabel" :for="codeId">Pix copia e cola</label>
      <textarea
        :id="codeId"
        class="control code"
        readonly
        rows="3"
        :value="payment.pix?.copyPaste"
      />
      <UiButton variant="secondary" block @click="copy">
        {{ copied ? 'Código copiado!' : 'Copiar código' }}
      </UiButton>
      <p class="sr" role="status">{{ copied ? 'Código copiado.' : '' }}</p>

      <div v-if="canSimulate" class="sim">
        <p class="simTitle">Modo demo</p>
        <div class="simBtns">
          <UiButton size="sm" @click="emit('simulate', 'paid')"
            >Simular pagamento aprovado</UiButton
          >
          <UiButton size="sm" variant="destructive" @click="emit('simulate', 'failed')">
            Simular pagamento recusado
          </UiButton>
        </div>
      </div>
    </template>

    <p v-else-if="payment?.status === 'paid'" class="state ok" role="status">
      Pagamento confirmado! Obrigado.
    </p>
    <p v-else-if="payment?.status === 'failed'" class="state bad" role="alert">
      Pagamento recusado. Tente novamente.
    </p>
    <p v-else-if="payment?.status === 'expired'" class="state bad" role="alert">
      O Pix expirou. Gere um novo código.
    </p>
    <p v-else-if="payment?.status === 'refunded'" class="state" role="status">
      Pagamento reembolsado.
    </p>
    <p v-else class="state" role="status">Gerando Pix…</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Payment } from '@/domain'
import { UiButton } from '@/components/ui'
import { formatBRL } from '@/utils/format'
import { fakeQrPath } from '../lib/fakeQr'

const props = defineProps<{
  payment: Payment | null
  /** Segundos restantes (de `usePayment().secondsLeft`). */
  secondsLeft: number
  /** Mostra os botões de simulação (de `usePayment().canSimulate`; só modo mock). */
  canSimulate?: boolean
}>()
const emit = defineEmits<{ simulate: [result: 'paid' | 'failed']; copied: [] }>()

const codeId = useId()
const copied = ref(false)
const qr = computed(() => fakeQrPath(props.payment?.pix?.copyPaste ?? props.payment?.id ?? ''))
const countdown = computed(() => {
  const m = Math.floor(props.secondsLeft / 60)
  const s = props.secondsLeft % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

async function copy() {
  const text = props.payment?.pix?.copyPaste
  if (!text) return
  try {
    await navigator.clipboard?.writeText(text)
  } catch {
    document.getElementById(codeId)?.focus()
    ;(document.getElementById(codeId) as HTMLTextAreaElement | null)?.select()
  }
  copied.value = true
  emit('copied')
  setTimeout(() => (copied.value = false), 2500)
}
</script>

<style scoped>
.pix {
  display: grid;
  gap: 0.75rem;
  justify-items: center;
  text-align: center;
}
.title {
  font-size: 1.125rem;
  font-weight: 600;
}
.qr {
  margin: 0;
  width: 12rem;
}
.qr svg {
  width: 100%;
  height: auto;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}
.fake {
  font-size: 0.75rem;
  color: var(--muted-foreground);
}
.codeLabel {
  font-size: 0.875rem;
  font-weight: 500;
}
.code {
  width: 100%;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  resize: none;
}
.pix > :is(button, a, textarea) {
  width: 100%;
}
.sim {
  width: 100%;
  border: 1px dashed var(--border);
  border-radius: 0.5rem;
  padding: 0.75rem;
}
.simTitle {
  font-size: 0.75rem;
  color: var(--muted-foreground);
  margin-bottom: 0.5rem;
}
.simBtns {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
}
.state {
  font-weight: 500;
}
.ok {
  color: var(--primary);
}
.bad {
  color: var(--destructive);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
