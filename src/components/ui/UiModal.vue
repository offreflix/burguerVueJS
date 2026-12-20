<template>
  <dialog
    ref="dialog"
    class="modal"
    :aria-labelledby="titleId"
    @cancel.prevent="close"
    @click="onBackdrop"
    @close="onNativeClose"
  >
    <div class="panel" @click.stop>
      <header class="head">
        <h2 :id="titleId" class="title">{{ title }}</h2>
        <button type="button" class="closeBtn" aria-label="Fechar" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>
      <div class="body"><slot /></div>
      <footer v-if="$slots.footer" class="foot"><slot name="footer" /></footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = defineProps<{ modelValue: boolean; title: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean]; close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

function sync(open: boolean) {
  const el = dialog.value
  if (!el) return
  if (open && !el.open) {
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
    void nextTick(() =>
      el.querySelector<HTMLElement>('[autofocus], input, select, textarea')?.focus(),
    )
  } else if (!open && el.open) {
    if (typeof el.close === 'function') el.close()
    else el.removeAttribute('open')
  }
}

function close() {
  emit('update:modelValue', false)
  emit('close')
}

function onNativeClose() {
  // Fechado pelo navegador (ex.: <form method="dialog">): mantém o v-model coerente.
  if (props.modelValue) close()
}

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

onMounted(() => sync(props.modelValue))
watch(() => props.modelValue, sync)
onBeforeUnmount(() => {
  if (dialog.value?.open && typeof dialog.value.close === 'function') dialog.value.close()
})
</script>

<style scoped>
.modal {
  width: min(32rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 1rem;
  background: var(--card);
  color: var(--foreground);
  box-shadow:
    0 0 0 1px var(--border),
    0 20px 50px rgb(0 0 0 / 0.3);
}
@media (max-width: 40rem) {
  /* Mobile: bottom-sheet. */
  .modal {
    width: 100vw;
    max-width: 100vw;
    max-height: 92dvh;
    margin: auto 0 0;
    border-radius: 1.25rem 1.25rem 0 0;
  }
  .panel {
    max-height: 92dvh;
  }
  .body {
    padding-bottom: calc(1.25rem + env(safe-area-inset-bottom));
  }
  .closeBtn {
    width: 2.5rem;
    height: 2.5rem;
  }
}
.modal::backdrop {
  background: rgb(0 0 0 / 0.5);
}
.panel {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 2rem);
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--border);
}
.title {
  font-size: 1.125rem;
}
.closeBtn {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: var(--muted-foreground);
}
.closeBtn:hover {
  background: var(--muted);
  color: var(--foreground);
}
.closeBtn svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
.body {
  padding: 1.25rem;
  overflow-y: auto;
}
.foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid var(--border);
}
@media (max-width: 640px) {
  /* bottom-sheet no mobile */
  .modal {
    width: 100vw;
    max-width: 100vw;
    max-height: 92dvh;
    margin: auto 0 0;
    border-radius: 1rem 1rem 0 0;
  }
  .panel {
    max-height: 92dvh;
  }
  .foot {
    flex-wrap: wrap;
    padding-bottom: max(0.875rem, env(safe-area-inset-bottom));
  }
  .foot > :deep(*) {
    flex: 1 1 8rem;
  }
}
</style>
