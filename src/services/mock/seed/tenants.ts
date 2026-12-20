import type { BusinessHours, Tenant } from '@/domain'
import { DEMO_SLUG, DEMO_TENANT_ID, PLAN_PRO } from './ids'

const hours: BusinessHours[] = ([0, 1, 2, 3, 4, 5, 6] as const).map((weekday) => ({
  weekday,
  open: '18:00',
  close: weekday === 5 || weekday === 6 ? '23:59' : '23:00',
  closed: weekday === 1,
}))

export function seedTenants(): Tenant[] {
  return [
    {
      id: DEMO_TENANT_ID,
      slug: DEMO_SLUG,
      name: 'Burguer Station',
      logo: '/img/logo.png',
      theme: { primary: 'oklch(0.457 0.24 277.023)', cover: '/img/burger.jpg' },
      hours,
      planId: PLAN_PRO,
      status: 'active',
      contact: {
        phone: '11999990000',
        whatsapp: '11999990000',
        email: 'contato@burguerstation.test',
      },
      createdAt: '2026-01-01T12:00:00.000Z',
    },
  ]
}
