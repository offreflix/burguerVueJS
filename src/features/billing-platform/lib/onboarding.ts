export type OnboardingStepId = 'store' | 'product' | 'hours' | 'delivery' | 'payment' | 'publish'

export interface OnboardingStep {
  id: OnboardingStepId
  title: string
  description: string
  /** Rota (de outra feature) onde o passo é concluído. */
  to: string
  done: boolean
  /** Passo derivado dos serviços (true) ou marcado manualmente (false). */
  derived: boolean
}

export interface OnboardingInput {
  tenant: {
    name?: string
    contact?: { phone?: string; whatsapp?: string; email?: string; address?: string }
    hours?: { closed?: boolean }[]
    status?: string
    paused?: boolean
  } | null
  productCount: number
  zoneCount: number
  /** Marcações manuais (pagamento e publicação). */
  manual: Partial<Record<OnboardingStepId, boolean>>
}

/** Pura: monta o checklist a partir de dados reais dos serviços. */
export function buildOnboarding(input: OnboardingInput): OnboardingStep[] {
  const t = input.tenant
  const c = t?.contact
  return [
    {
      id: 'store',
      title: 'Dados da loja',
      description: 'Nome, telefone/WhatsApp e endereço para o cliente falar com você.',
      to: '/admin/settings',
      done: !!t?.name && !!(c?.phone || c?.whatsapp) && !!(c?.address || c?.email),
      derived: true,
    },
    {
      id: 'product',
      title: 'Primeiro produto',
      description: 'Cadastre ao menos um item no cardápio.',
      to: '/admin/menu',
      done: input.productCount > 0,
      derived: true,
    },
    {
      id: 'hours',
      title: 'Horário de funcionamento',
      description: 'Defina em quais dias e horas você recebe pedidos.',
      to: '/admin/settings',
      done: !!t?.hours?.some((h) => !h.closed),
      derived: true,
    },
    {
      id: 'delivery',
      title: 'Entrega',
      description: 'Configure ao menos uma zona de entrega (ou apenas retirada).',
      to: '/admin/delivery',
      done: input.zoneCount > 0 || !!input.manual.delivery,
      derived: true,
    },
    {
      id: 'payment',
      title: 'Formas de pagamento',
      description: 'Confirme como você recebe: Pix, cartão ou dinheiro.',
      to: '/admin/payments',
      done: !!input.manual.payment,
      derived: false,
    },
    {
      id: 'publish',
      title: 'Publicar a loja',
      description: 'Deixe a loja visível para os clientes.',
      to: '/admin/onboarding',
      done: !!input.manual.publish,
      derived: false,
    },
  ]
}

export function onboardingProgress(steps: OnboardingStep[]) {
  const done = steps.filter((s) => s.done).length
  return {
    done,
    total: steps.length,
    percent: steps.length ? Math.round((done / steps.length) * 100) : 0,
    complete: done === steps.length,
    next: steps.find((s) => !s.done) ?? null,
  }
}
