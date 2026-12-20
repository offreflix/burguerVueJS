/**
 * CONTRATOS DE SERVIÇO — fronteira entre a UI e o "backend".
 *
 * Regras:
 *  - Tudo é assíncrono (Promise) para que o adaptador HTTP seja plug-and-play.
 *  - Dinheiro em centavos. Datas em ISO 8601.
 *  - Serviços escopados por loja recebem `tenantId` como 1º argumento.
 *  - Erros: lançar `ApiError` (src/utils/errors.ts).
 *  - Alterar este arquivo só quando estritamente necessário (afeta todos os agentes).
 */
import type {
  Address,
  Category,
  CepLookup,
  ConsentKind,
  ConsentRecord,
  Coupon,
  CouponContext,
  CouponValidation,
  CreateOrderInput,
  CreatePaymentInput,
  CreateTenantInput,
  DateRange,
  DeliveryQuote,
  DeliverySettings,
  DeliveryZone,
  Id,
  BillingInterval,
  BillingPaymentMethod,
  Invoice,
  NewNotification,
  Notification,
  Order,
  OrderEvent,
  OrderFilter,
  OrderStatus,
  Payment,
  PaymentStatus,
  Plan,
  PlatformSummary,
  Product,
  ProductFilter,
  Promotion,
  PromotionDraft,
  ReportSummary,
  Session,
  SignInInput,
  SignUpInput,
  Subscription,
  Tenant,
  TenantStatus,
  Unsubscribe,
  User,
} from '@/domain'

/** Remove `id` (opcional na criação) e campos gerados pelo servidor. */
export type Draft<T, K extends keyof T = never> = Omit<T, 'id' | K> & { id?: Id }

// ---------------------------------------------------------------- Auth
export interface AuthService {
  /** Sessão atual ou `null`. */
  getSession(): Promise<Session | null>
  signIn(input: SignInInput): Promise<Session>
  signUp(input: SignUpInput): Promise<Session>
  signOut(): Promise<void>
  /** Notifica login/logout (inclusive em outras abas). */
  onSessionChange(cb: (session: Session | null) => void): Unsubscribe
  requestPasswordReset(email: string): Promise<void>
  /** Equipe da loja (owner/staff). */
  listStaff(tenantId: Id): Promise<User[]>
  inviteStaff(tenantId: Id, input: { name: string; email: string }): Promise<User>
  removeStaff(tenantId: Id, userId: Id): Promise<void>
}

// ---------------------------------------------------------------- Tenant
export interface TenantService {
  getBySlug(slug: string): Promise<Tenant | null>
  getById(id: Id): Promise<Tenant | null>
  /** Todas as lojas (superadmin). */
  list(): Promise<Tenant[]>
  create(input: CreateTenantInput): Promise<Tenant>
  update(id: Id, patch: Partial<Omit<Tenant, 'id' | 'createdAt'>>): Promise<Tenant>
  setStatus(id: Id, status: TenantStatus): Promise<Tenant>
  /** Disponibilidade de slug (para o onboarding). */
  isSlugAvailable(slug: string): Promise<boolean>
}

// ---------------------------------------------------------------- Menu
export interface MenuService {
  listCategories(tenantId: Id): Promise<Category[]>
  saveCategory(tenantId: Id, category: Draft<Category, 'tenantId'>): Promise<Category>
  deleteCategory(tenantId: Id, id: Id): Promise<void>
  listProducts(tenantId: Id, filter?: ProductFilter): Promise<Product[]>
  getProduct(tenantId: Id, id: Id): Promise<Product | null>
  saveProduct(tenantId: Id, product: Draft<Product, 'tenantId'>): Promise<Product>
  deleteProduct(tenantId: Id, id: Id): Promise<void>
  setProductAvailability(tenantId: Id, id: Id, available: boolean): Promise<Product>
  /** Devolve a URL da imagem (mock: data URL; real: upload para storage/CDN). */
  uploadImage(tenantId: Id, file: File): Promise<string>
  subscribe(tenantId: Id, cb: () => void): Unsubscribe
}

// ---------------------------------------------------------------- Orders
export interface OrderService {
  create(tenantId: Id, input: CreateOrderInput): Promise<Order>
  get(tenantId: Id, id: Id): Promise<Order | null>
  list(tenantId: Id, filter?: OrderFilter): Promise<Order[]>
  /** Valida a máquina de estados (`canTransition`). */
  updateStatus(
    tenantId: Id,
    id: Id,
    status: OrderStatus,
    opts?: { by?: string; note?: string },
  ): Promise<Order>
  cancel(tenantId: Id, id: Id, reason?: string): Promise<Order>
  /** TEMPO REAL: chamado a cada criação/alteração (inclusive de outras abas). */
  subscribe(tenantId: Id, cb: (event: OrderEvent) => void): Unsubscribe
}

// ---------------------------------------------------------------- Payments
export interface PaymentService {
  create(tenantId: Id, input: CreatePaymentInput): Promise<Payment>
  get(tenantId: Id, id: Id): Promise<Payment | null>
  getByOrder(tenantId: Id, orderId: Id): Promise<Payment | null>
  /** Admin: lista os pagamentos da loja (mais recentes primeiro). GET /tenants/:t/payments */
  list?(tenantId: Id): Promise<Payment[]>
  refund(tenantId: Id, id: Id): Promise<Payment>
  /** Notifica mudança de status (webhook/polling no backend real). */
  subscribe(tenantId: Id, paymentId: Id, cb: (payment: Payment) => void): Unsubscribe
  /** SÓ MOCK: simula o retorno do gateway. Backend real: não existe (webhook). */
  simulate?(
    tenantId: Id,
    id: Id,
    status: Extract<PaymentStatus, 'paid' | 'failed' | 'expired'>,
  ): Promise<Payment>
}

// ---------------------------------------------------------------- Delivery
export interface DeliveryService {
  /** Consulta CEP (ViaCEP no real). `null` se não existir. */
  lookupCep(cep: string): Promise<CepLookup | null>
  /** Cotação de frete/prazo para o endereço. */
  quote(tenantId: Id, address: Address, subtotalCents: number): Promise<DeliveryQuote>
  listZones(tenantId: Id): Promise<DeliveryZone[]>
  saveZone(tenantId: Id, zone: Draft<DeliveryZone, 'tenantId'>): Promise<DeliveryZone>
  deleteZone(tenantId: Id, id: Id): Promise<void>
  /** Configurações de retirada/frete grátis/preparo (padrão se ainda não salvas). */
  getSettings(tenantId: Id): Promise<DeliverySettings>
  saveSettings(
    tenantId: Id,
    settings: Omit<DeliverySettings, 'id' | 'tenantId'>,
  ): Promise<DeliverySettings>
}

// ---------------------------------------------------------------- Coupons
export interface CouponService {
  list(tenantId: Id): Promise<Coupon[]>
  save(tenantId: Id, coupon: Draft<Coupon, 'tenantId' | 'usedCount'>): Promise<Coupon>
  remove(tenantId: Id, id: Id): Promise<void>
  /** `ctx` é opcional (aditivo): cliente, tipo de entrega, subtotais por categoria etc. */
  validate(
    tenantId: Id,
    code: string,
    subtotalCents: number,
    ctx?: CouponContext,
  ): Promise<CouponValidation>
  /** Marca uso (chamar ao confirmar o pedido). `customerKey` alimenta o limite por cliente. */
  redeem(tenantId: Id, code: string, customerKey?: string): Promise<void>
}

// ---------------------------------------------------------------- Promotions
export interface PromotionService {
  /** Todas as promoções da loja (admin). */
  list(tenantId: Id): Promise<Promotion[]>
  /** Ativas e dentro da vigência (vitrine). `now` injetável para testes. */
  listActive(tenantId: Id, now?: Date): Promise<Promotion[]>
  /** Cria (sem `id`) ou atualiza (com `id`). Valida e lança `ApiError` 400. */
  save(tenantId: Id, promotion: PromotionDraft & { id?: Id }): Promise<Promotion>
  remove(tenantId: Id, id: Id): Promise<void>
}

// ---------------------------------------------------------------- Reports
export interface ReportService {
  summary(tenantId: Id, range: DateRange): Promise<ReportSummary>
  /** Superadmin. */
  platformSummary(): Promise<PlatformSummary>
}

// ---------------------------------------------------------------- Billing (SaaS)
export interface BillingService {
  listPlans(): Promise<Plan[]>
  savePlan(plan: Draft<Plan>): Promise<Plan>
  getSubscription(tenantId: Id): Promise<Subscription | null>
  /** Superadmin. */
  listSubscriptions(): Promise<Subscription[]>
  changePlan(tenantId: Id, planId: Id, interval?: BillingInterval): Promise<Subscription>
  cancel(tenantId: Id): Promise<Subscription>
  listInvoices(tenantId: Id): Promise<Invoice[]>
  /** Inicia o período de teste (14 dias por padrão) no plano indicado. */
  startTrial(tenantId: Id, planId: Id, days?: number): Promise<Subscription>
  /** Desfaz o cancelamento agendado. */
  resume(tenantId: Id): Promise<Subscription>
  /** SIMULADO no mock; no real, o pagamento confirma por webhook do provedor. */
  payInvoice(tenantId: Id, invoiceId: Id): Promise<Invoice>
  getPaymentMethod(tenantId: Id): Promise<BillingPaymentMethod | null>
  /** Recebe só dados não sensíveis (nunca número completo/CVV). */
  setPaymentMethod(
    tenantId: Id,
    input: Omit<BillingPaymentMethod, 'id' | 'tenantId'>,
  ): Promise<BillingPaymentMethod>
}

// ---------------------------------------------------------------- Notifications
export interface NotificationService {
  list(tenantId: Id, opts?: { userId?: Id; unreadOnly?: boolean }): Promise<Notification[]>
  push(tenantId: Id, input: NewNotification): Promise<Notification>
  markRead(tenantId: Id, id: Id): Promise<void>
  markAllRead(tenantId: Id, userId?: Id): Promise<void>
  subscribe(tenantId: Id, cb: (n: Notification) => void): Unsubscribe
}

// ---------------------------------------------------------------- Observabilidade
export interface AnalyticsService {
  track(event: string, props?: Record<string, string | number | boolean>): void
  page(path: string): void
}

export interface ErrorReporter {
  captureException(error: unknown, context?: Record<string, unknown>): void
  captureMessage(message: string, level?: 'info' | 'warning' | 'error'): void
}

// ---------------------------------------------------------------- Consent (LGPD)
export interface ConsentService {
  /** Último estado de cada tipo para o sujeito atual (usuário ou id anônimo). */
  getAll(): Promise<ConsentRecord[]>
  /** Registra (append-only) o aceite/recusa. */
  set(
    kind: ConsentKind,
    granted: boolean,
    opts?: { tenantId?: Id; version?: string },
  ): Promise<ConsentRecord>
  has(kind: ConsentKind): Promise<boolean>
  /** Direito de acesso: exporta todos os dados do usuário (JSON). */
  exportUserData(userId: Id): Promise<Record<string, unknown>>
  /** Direito de exclusão/anonimização. */
  deleteUserData(userId: Id): Promise<void>
}

// ---------------------------------------------------------------- Agregado
export interface Services {
  auth: AuthService
  tenants: TenantService
  menu: MenuService
  orders: OrderService
  payments: PaymentService
  delivery: DeliveryService
  coupons: CouponService
  promotions: PromotionService
  reports: ReportService
  billing: BillingService
  notifications: NotificationService
  analytics: AnalyticsService
  errors: ErrorReporter
  consent: ConsentService
}
