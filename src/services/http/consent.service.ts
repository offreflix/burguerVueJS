import type { ConsentService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createConsentHttp(_client?: HttpClient): ConsentService {
  return notImplementedService<ConsentService>({
    getAll: 'GET /consents',
    set: 'POST /consents (append-only)',
    has: 'GET /consents?kind=',
    exportUserData: 'GET /users/:userId/export (LGPD art. 18)',
    deleteUserData: 'DELETE /users/:userId (LGPD art. 18, anonimiza pedidos)',
  })
}
