import type { Session, SignUpInput, User } from '@/domain'
import { ApiError } from '@/utils/errors'
import { slugify } from '@/utils/format'
import { uuid } from '@/utils/uuid'
import type { AuthService } from '../contracts'
import { delay } from './collection'
import { sessionCol, tenantsCol, usersCol } from './db'
import { PLAN_FREE, type UserRecord } from './seed'

const SESSION_ID = 'current'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

function publicUser(record: UserRecord): User {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...user } = record
  return user
}

async function startSession(record: UserRecord): Promise<Session> {
  const session: Session = {
    token: uuid(),
    user: publicUser(record),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  }
  await sessionCol().upsert({ ...session, id: SESSION_ID })
  return session
}

async function currentSession(): Promise<Session | null> {
  const stored = await sessionCol().get(SESSION_ID)
  if (!stored) return null
  if (new Date(stored.expiresAt).getTime() < Date.now()) {
    await sessionCol().remove(SESSION_ID)
    return null
  }
  const { id: _id, ...session } = stored
  void _id
  return session
}

// TODO(agent-1): auth — refinar (força de senha, bloqueio por tentativas, convite por e-mail real,
// papéis por loja, "lembrar-me"). Backend real: Supabase Auth / JWT + refresh.
export function createAuthMock(): AuthService {
  return {
    getSession: () => currentSession(),

    async signIn({ email, password }) {
      const record = (await usersCol().list()).find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
      )
      if (!record) throw new ApiError('E-mail ou senha inválidos.', 401, 'UNAUTHORIZED')
      return startSession(record)
    },

    async signUp(input: SignUpInput) {
      const email = input.email.trim().toLowerCase()
      const users = usersCol()
      if ((await users.list()).some((u) => u.email.toLowerCase() === email)) {
        throw new ApiError('Já existe uma conta com este e-mail.', 409, 'CONFLICT')
      }
      let tenantId: string | null = null
      if (input.role === 'owner') {
        const name = input.tenantName?.trim()
        if (!name) throw new ApiError('Informe o nome da loja.', 400, 'VALIDATION')
        const slug = slugify(name)
        if ((await tenantsCol().list()).some((t) => t.slug === slug)) {
          throw new ApiError('Já existe uma loja com este endereço.', 409, 'CONFLICT')
        }
        const tenant = await tenantsCol().insert({
          slug,
          name,
          theme: { primary: 'oklch(0.457 0.24 277.023)' },
          hours: [],
          planId: PLAN_FREE,
          status: 'trial',
          contact: {},
          createdAt: new Date().toISOString(),
        })
        tenantId = tenant.id
      }
      const record = await users.insert({
        tenantId,
        name: input.name.trim(),
        email,
        phone: input.phone,
        role: input.role === 'owner' ? 'owner' : 'customer',
        createdAt: new Date().toISOString(),
        password: input.password,
      })
      return startSession(record)
    },

    async signOut() {
      if (await sessionCol().get(SESSION_ID)) await sessionCol().remove(SESSION_ID)
    },

    onSessionChange(cb) {
      return sessionCol().subscribe(() => {
        void currentSession().then(cb)
      })
    },

    async requestPasswordReset() {
      // Mock: não envia e-mail. TODO(agent-1): simular tela de "link enviado".
      await delay(undefined)
    },

    async listStaff(tenantId) {
      const all = await usersCol().list((u) => u.tenantId === tenantId && u.role !== 'customer')
      return all.map(publicUser)
    },

    async inviteStaff(tenantId, { name, email }) {
      const mail = email.trim().toLowerCase()
      if ((await usersCol().list()).some((u) => u.email.toLowerCase() === mail)) {
        throw new ApiError('Já existe uma conta com este e-mail.', 409, 'CONFLICT')
      }
      const record = await usersCol().insert({
        tenantId,
        name: name.trim(),
        email: mail,
        role: 'staff',
        createdAt: new Date().toISOString(),
        password: 'trocar123', // mock: o real envia convite por e-mail
      })
      return publicUser(record)
    },

    async removeStaff(tenantId, userId) {
      const user = await usersCol().get(userId)
      if (!user || user.tenantId !== tenantId || user.role !== 'staff') {
        throw new ApiError('Funcionário não encontrado.', 404, 'NOT_FOUND')
      }
      await usersCol().remove(userId)
    },
  }
}
