import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { services } from '@/services/container'
import type { ConsentKind, ConsentRecord } from '@/domain'
import { analyticsAllowed } from '../observability/consentGate'
import { LEGAL_VERSION } from '../constants'

export const useLaunchConsentStore = defineStore('launchConsent', () => {
  const records = ref<ConsentRecord[]>([])
  const loaded = ref(false)

  const granted = (kind: ConsentKind) => records.value.some((r) => r.kind === kind && r.granted)
  /** O banner some quando o usuário já tomou uma decisão (registro `cookies`). */
  const decided = computed(() => records.value.some((r) => r.kind === 'cookies'))

  async function load() {
    records.value = await services.consent.getAll()
    analyticsAllowed.value = granted('analytics')
    loaded.value = true
  }

  async function save(choice: { analytics: boolean; marketing: boolean }) {
    const opts = { version: LEGAL_VERSION }
    await services.consent.set('cookies', true, opts) // cookies essenciais: sempre ativos
    await services.consent.set('analytics', choice.analytics, opts)
    await services.consent.set('marketing', choice.marketing, opts)
    await load()
  }

  const acceptAll = () => save({ analytics: true, marketing: true })
  const rejectOptional = () => save({ analytics: false, marketing: false })

  return { records, loaded, decided, granted, load, save, acceptAll, rejectOptional }
})
