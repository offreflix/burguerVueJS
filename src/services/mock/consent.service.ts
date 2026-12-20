import type { ConsentKind, ConsentRecord } from '@/domain'
import { uuid } from '@/utils/uuid'
import type { ConsentService } from '../contracts'
import { consentsCol, notificationsCol, ordersCol, usersCol, sessionCol } from './db'
import { delay } from './collection'

const ANON_KEY = 'burguer:v1:anon-id'
export const CONSENT_VERSION = '2026-01'

function anonymousId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY)
    if (!id) {
      id = `anon-${uuid()}`
      localStorage.setItem(ANON_KEY, id)
    }
    return id
  } catch {
    return 'anon-volatile'
  }
}

async function subjectId(): Promise<string> {
  const session = await sessionCol().get('current')
  return session?.user.id ?? anonymousId()
}

// TODO(agent-10): launch — banner de cookies, páginas de termos/privacidade, trilha de auditoria.
export function createConsentMock(): ConsentService {
  async function getAll(): Promise<ConsentRecord[]> {
    const subject = await subjectId()
    const latest = new Map<ConsentKind, ConsentRecord>()
    const records = (await consentsCol().list((c) => c.subjectId === subject)).sort((a, b) =>
      a.at.localeCompare(b.at),
    )
    for (const r of records) latest.set(r.kind, r)
    return [...latest.values()]
  }

  return {
    getAll,

    async set(kind, granted, opts) {
      return consentsCol().insert({
        subjectId: await subjectId(),
        tenantId: opts?.tenantId,
        kind,
        granted,
        version: opts?.version ?? CONSENT_VERSION,
        at: new Date().toISOString(),
      })
    },

    async has(kind) {
      return (await getAll()).some((c) => c.kind === kind && c.granted)
    },

    async exportUserData(userId) {
      const user = usersCol()
        .readAll()
        .find((u) => u.id === userId)
      const profile = user ? { ...user, password: undefined } : null
      return delay({
        exportedAt: new Date().toISOString(),
        profile,
        orders: ordersCol()
          .readAll()
          .filter((o) => o.customer.userId === userId),
        consents: consentsCol()
          .readAll()
          .filter((c) => c.subjectId === userId),
        notifications: notificationsCol()
          .readAll()
          .filter((n) => n.userId === userId),
      })
    },

    async deleteUserData(userId) {
      // Anonimiza pedidos (mantém financeiro), remove perfil e consentimentos.
      for (const o of ordersCol()
        .readAll()
        .filter((x) => x.customer.userId === userId)) {
        await ordersCol().update(o.id, {
          customer: { name: 'Cliente removido', phone: '' },
        })
      }
      for (const c of consentsCol()
        .readAll()
        .filter((x) => x.subjectId === userId)) {
        await consentsCol().remove(c.id)
      }
      if (
        usersCol()
          .readAll()
          .some((u) => u.id === userId)
      )
        await usersCol().remove(userId)
    },
  }
}
