/**
 * API pública da feature `billing-platform` para outras features:
 *   import { usePlanLimits, checkPlanLimit, assertWithinPlan, useEffectiveTenantId } from '@/features/billing-platform/public'
 */
export { usePlanLimits, checkPlanLimit, assertWithinPlan, loadPlanSnapshot } from './usePlanLimits'
export { useEffectiveTenantId, useImpersonation } from './composables'
export { checkLimit } from './lib/limits'
export type { LimitCheck } from './lib/limits'
export type { LimitKey } from './lib/plans'
