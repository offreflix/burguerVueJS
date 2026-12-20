<template>
  <dialog
    ref="dialogRef"
    class="confirmDialog"
    :aria-labelledby="titleId"
    :aria-describedby="descId"
    @cancel.prevent="emit('cancel')"
    @click="onBackdrop"
  >
    <form method="dialog" class="body" @submit.prevent="emit('confirm')">
      <h2 :id="titleId">{{ title }}</h2>
      <p :id="descId">{{ message }}</p>
      <div class="buttons">
        <button ref="cancelRef" type="button" class="btn btn-secondary" @click="emit('cancel')">
          {{ cancelLabel }}
        </button>
        <button type="submit" class="btn btn-destructive">{{ confirmLabel }}</button>
      </div>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
  }>(),
  { confirmLabel: 'Confirmar', cancelLabel: 'Voltar' },
)
const emit = defineEmits<{ confirm: []; cancel: [] }>()

const id = useId()
const titleId = `${id}-title`
const descId = `${id}-desc`
const dialogRef = ref<HTMLDialogElement | null>(null)
const cancelRef = ref<HTMLButtonElement | null>(null)
let previouslyFocused: HTMLElement | null = null

watch(
  () => props.open,
  async (open) => {
    const dlg = dialogRef.value
    if (!dlg) return
    if (open && !dlg.open) {
      previouslyFocused = document.activeElement as HTMLElement | null
      dlg.showModal()
      await nextTick()
      cancelRef.value?.focus()
    } else if (!open && dlg.open) {
      dlg.close()
      previouslyFocused?.focus?.()
      previouslyFocused = null
    }
  },
  { flush: 'post' },
)

function onBackdrop(event: MouseEvent) {
  if (event.target === dialogRef.value) emit('cancel')
}
</script>

<style scoped>
.confirmDialog {
  margin: auto;
  width: min(26rem, calc(100vw - 2rem));
  padding: 0;
  border: 0;
  border-radius: 1rem;
  color: var(--foreground);
  background: var(--card, var(--background));
  box-shadow:
    0 0 0 1px var(--border),
    0 20px 50px rgb(0 0 0 / 0.35);
}

.confirmDialog::backdrop {
  background: rgb(0 0 0 / 0.55);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
}

h2 {
  font-size: 1.125rem;
}

p {
  font-size: 0.875rem;
  color: var(--muted-foreground);
}

.buttons {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
</style>
