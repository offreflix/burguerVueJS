import type { AuthService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

// TODO(backend): trocar por chamadas `client.*`. Ex.: Supabase Auth ou JWT próprio.
export function createAuthHttp(_client?: HttpClient): AuthService {
  return notImplementedService<AuthService>({
    getSession: 'GET /auth/session',
    signIn: 'POST /auth/login',
    signUp: 'POST /auth/register',
    signOut: 'POST /auth/logout',
    onSessionChange: 'poll GET /auth/session ou supabase.auth.onAuthStateChange',
    requestPasswordReset: 'POST /auth/password-reset',
    listStaff: 'GET /tenants/:tenantId/staff',
    inviteStaff: 'POST /tenants/:tenantId/staff/invite',
    removeStaff: 'DELETE /tenants/:tenantId/staff/:userId',
  })
}
