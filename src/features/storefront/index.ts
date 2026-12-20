import { defineFeature } from '../types'

// Feature "storefront": vitrine pública, carrinho e checkout. Veja README.md desta pasta.
export default defineFeature({
  name: 'storefront',
  // `/:slug` é a casca do router (StoreHomeView), que renderiza `views/StorefrontView.vue`.
  routes: [
    {
      path: '/:slug/produto/:id',
      name: 'store-product',
      component: () => import('./views/ProductView.vue'),
      meta: { title: 'Produto', layout: 'store' },
    },
    {
      path: '/:slug/carrinho',
      name: 'store-cart',
      component: () => import('./views/CartView.vue'),
      meta: { title: 'Carrinho', layout: 'store' },
    },
    {
      path: '/:slug/checkout',
      name: 'store-checkout',
      component: () => import('./views/CheckoutView.vue'),
      meta: { title: 'Finalizar pedido', layout: 'store' },
    },
    {
      // Confirmação simples; o acompanhamento completo é `/:slug/pedido/:id` (feature `tracking`).
      path: '/:slug/pedido-confirmado/:id',
      name: 'store-order-confirmed',
      component: () => import('./views/OrderConfirmView.vue'),
      meta: { title: 'Pedido recebido', layout: 'store' },
    },
  ],
  nav: [{ area: 'store', label: 'Carrinho', to: '/:slug/carrinho', order: 50 }],
})
