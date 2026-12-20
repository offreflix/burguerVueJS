import type { Services } from '../contracts'
import { createAnalyticsMock, createErrorReporterMock } from './analytics.service'
import { createAuthMock } from './auth.service'
import { createBillingMock } from './billing.service'
import { createConsentMock } from './consent.service'
import { createCouponMock } from './coupon.service'
import { createDeliveryMock } from './delivery.service'
import { createMenuMock } from './menu.service'
import { createNotificationMock } from './notification.service'
import { createOrderMock } from './order.service'
import { createPaymentMock } from './payment.service'
import { createPromotionMock } from './promotion.service'
import { createReportMock } from './report.service'
import { createTenantMock } from './tenant.service'

export function createMockServices(): Services {
  return {
    auth: createAuthMock(),
    tenants: createTenantMock(),
    menu: createMenuMock(),
    orders: createOrderMock(),
    payments: createPaymentMock(),
    delivery: createDeliveryMock(),
    coupons: createCouponMock(),
    promotions: createPromotionMock(),
    reports: createReportMock(),
    billing: createBillingMock(),
    notifications: createNotificationMock(),
    analytics: createAnalyticsMock(),
    errors: createErrorReporterMock(),
    consent: createConsentMock(),
  }
}

export { resetMockData } from './db'
export { setMockLatency } from './collection'
