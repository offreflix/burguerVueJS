import type { PaymentMethod, PaymentStatus } from '@/domain'

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: 'Pix',
  card: 'Cartão',
  cash: 'Dinheiro',
}

export const STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  failed: 'Recusado',
  expired: 'Expirado',
  refunded: 'Reembolsado',
}

export const STATUS_TONE: Record<
  PaymentStatus,
  'neutral' | 'primary' | 'success' | 'warning' | 'danger'
> = {
  pending: 'warning',
  paid: 'success',
  failed: 'danger',
  expired: 'neutral',
  refunded: 'primary',
}
