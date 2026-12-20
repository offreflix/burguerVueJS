import type { ReportService } from '../contracts'
import type { HttpClient } from './client'
import { notImplementedService } from './not-implemented'

export function createReportHttp(_client?: HttpClient): ReportService {
  return notImplementedService<ReportService>({
    summary: 'GET /tenants/:tenantId/reports/summary?from=&to=',
    platformSummary: 'GET /platform/summary (superadmin)',
  })
}
