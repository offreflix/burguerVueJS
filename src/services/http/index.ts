import type { Services } from '../contracts'
import { createAnalyticsHttp, createErrorReporterHttp } from './analytics.service'
import { createAuthHttp } from './auth.service'
import { createBillingHttp } from './billing.service'
import { createHttpClient, type HttpClient } from './client'
import { createConsentHttp } from './consent.service'
import { createCouponHttp } from './coupon.service'
import { createPromotionHttp } from './promotion.service'
import { createDeliveryHttp } from './delivery.service'
import { createMenuHttp } from './menu.service'
import { createNotificationHttp } from './notification.service'
import { createOrderHttp } from './order.service'
import { createPaymentHttp } from './payment.service'
import { createReportHttp } from './report.service'
import { createTenantHttp } from './tenant.service'

export function createHttpServices(client: HttpClient = createHttpClient()): Services {
  return {
    auth: createAuthHttp(client),
    tenants: createTenantHttp(client),
    menu: createMenuHttp(client),
    orders: createOrderHttp(client),
    payments: createPaymentHttp(client),
    delivery: createDeliveryHttp(client),
    coupons: createCouponHttp(client),
    promotions: createPromotionHttp(client),
    reports: createReportHttp(client),
    billing: createBillingHttp(client),
    notifications: createNotificationHttp(client),
    analytics: createAnalyticsHttp(client),
    errors: createErrorReporterHttp(client),
    consent: createConsentHttp(client),
  }
}
