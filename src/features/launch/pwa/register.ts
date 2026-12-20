/**
 * Registro do service worker. Só em produção (`import.meta.env.PROD`) para não atrapalhar
 * HMR/dev. Atualização: o novo SW assume no próximo carregamento (sem recarregar sozinho).
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}

/** Em dev, remove SWs antigos para não servir cache velho. */
export function unregisterServiceWorkersInDev(): void {
  if (import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return
  void navigator.serviceWorker
    .getRegistrations()
    .then((rs) => rs.forEach((r) => void r.unregister()))
    .catch(() => undefined)
}
