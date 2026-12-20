import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { CartItem, Id, OrderPromotion, Promotion } from '@/domain'
import { itemTotal, subtotal } from '@/domain'
import {
  applyPromotions,
  cartToPromoLines,
  totalPromoDiscount,
} from '@/features/promos-reports/lib/promotions'
import { services } from '@/services/container'
import { uuid } from '@/utils/uuid'

const KEY = (tenantId: Id) => `burguer:v1:storefront:cart:${tenantId}`
const MAX_QTY = 99

interface Persisted {
  items: CartItem[]
  couponCode?: string
}

function read(tenantId: Id): Persisted {
  try {
    const raw = localStorage.getItem(KEY(tenantId))
    if (!raw) return { items: [] }
    const data = JSON.parse(raw) as Persisted
    if (!Array.isArray(data.items)) return { items: [] }
    const items = data.items.filter(
      (i) => i && typeof i.productId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0,
    )
    return { items, couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined }
  } catch {
    return { items: [] }
  }
}

const lineKey = (i: Pick<CartItem, 'productId' | 'options' | 'notes'>) =>
  [
    i.productId,
    i.options
      .map((o) => o.optionId)
      .sort()
      .join(','),
    (i.notes ?? '').trim(),
  ].join('|')

/** Carrinho da vitrine, persistido por loja em localStorage. */
export const useStorefrontCartStore = defineStore('storefront-cart', () => {
  const tenantId = ref<Id | null>(null)
  const items = ref<CartItem[]>([])
  const couponCode = ref<string | undefined>(undefined)
  /** Promoções vigentes da loja (não persistidas: sempre buscadas do serviço). */
  const promotions = ref<Promotion[]>([])

  /** Carrega o carrinho da loja (troca de loja troca de carrinho). */
  function load(id: Id) {
    if (tenantId.value === id) return
    tenantId.value = id
    promotions.value = []
    const saved = read(id)
    items.value = saved.items
    couponCode.value = saved.couponCode
  }

  watch(
    [items, couponCode],
    () => {
      if (!tenantId.value) return
      try {
        const data: Persisted = { items: items.value, couponCode: couponCode.value }
        localStorage.setItem(KEY(tenantId.value), JSON.stringify(data))
      } catch {
        /* storage cheio/indisponível: segue só em memória */
      }
    },
    { deep: true },
  )

  const count = computed(() => items.value.reduce((n, i) => n + i.quantity, 0))
  const subtotalCents = computed(() => subtotal(items.value))
  /** Promoções automáticas aplicáveis ao carrinho atual. */
  const appliedPromotions = computed<OrderPromotion[]>(() =>
    applyPromotions(cartToPromoLines(items.value), promotions.value),
  )
  const promoDiscountCents = computed(() =>
    Math.min(totalPromoDiscount(appliedPromotions.value), subtotalCents.value),
  )
  /** Subtotal já com promoções (base do cupom — regra acumulativa). */
  const netSubtotalCents = computed(() => subtotalCents.value - promoDiscountCents.value)
  const isEmpty = computed(() => items.value.length === 0)

  /** Busca as promoções vigentes da loja atual. Falha silenciosa (segue sem promoção). */
  async function refreshPromotions() {
    const id = tenantId.value
    if (!id) return
    try {
      const list = await services.promotions.listActive(id)
      if (tenantId.value === id) promotions.value = list
    } catch {
      if (tenantId.value === id) promotions.value = []
    }
  }

  function add(input: Omit<CartItem, 'id'>) {
    const key = lineKey(input)
    const same = items.value.find((i) => lineKey(i) === key)
    if (same) same.quantity = Math.min(MAX_QTY, same.quantity + input.quantity)
    else items.value.push({ ...input, id: uuid() })
  }

  function setQuantity(id: Id, quantity: number) {
    const line = items.value.find((i) => i.id === id)
    if (!line) return
    if (quantity <= 0) return remove(id)
    line.quantity = Math.min(MAX_QTY, Math.floor(quantity))
  }

  function setNotes(id: Id, notes: string) {
    const line = items.value.find((i) => i.id === id)
    if (line) line.notes = notes.trim() || undefined
  }

  function remove(id: Id) {
    items.value = items.value.filter((i) => i.id !== id)
  }

  function clear() {
    items.value = []
    couponCode.value = undefined
  }

  /** Atualiza preço-base de uma linha (ex.: preço mudou no cardápio). */
  function syncPrice(id: Id, unitPriceCents: number) {
    const line = items.value.find((i) => i.id === id)
    if (line) line.unitPriceCents = unitPriceCents
  }

  return {
    tenantId,
    items,
    couponCode,
    promotions,
    count,
    subtotalCents,
    appliedPromotions,
    promoDiscountCents,
    netSubtotalCents,
    isEmpty,
    load,
    refreshPromotions,
    add,
    setQuantity,
    setNotes,
    remove,
    clear,
    syncPrice,
    lineTotal: itemTotal,
  }
})
