import { shallowRef } from 'vue'

/** Último erro global capturado (usado por telas de erro). */
export const lastError = shallowRef<unknown>(null)
