import { defineFeature } from '../types'

// Feature "auth": login, cadastro (lojista/cliente), recuperação de senha, perfil,
// equipe e configurações da loja. Veja README.md.
const everyone = ['owner', 'staff', 'customer', 'superadmin'] as const

export default defineFeature({
  name: 'auth',
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('./LoginView.vue'),
      meta: { title: 'Entrar' },
    },
    {
      path: '/register',
      name: 'register-owner',
      component: () => import('./RegisterOwnerView.vue'),
      meta: { title: 'Cadastre sua loja' },
    },
    {
      path: '/register/cliente',
      name: 'register-customer',
      component: () => import('./RegisterCustomerView.vue'),
      meta: { title: 'Criar conta' },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('./ForgotPasswordView.vue'),
      meta: { title: 'Recuperar senha' },
    },
    {
      path: '/account',
      name: 'account',
      component: () => import('./ProfileView.vue'),
      meta: { title: 'Meu perfil', roles: [...everyone] },
    },
    {
      path: '/admin/team',
      name: 'admin-team',
      component: () => import('./TeamView.vue'),
      meta: { title: 'Equipe', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
    {
      path: '/admin/settings',
      name: 'admin-settings',
      component: () => import('./SettingsView.vue'),
      meta: { title: 'Configurações', layout: 'admin', roles: ['owner', 'superadmin'] },
    },
  ],
  nav: [
    {
      area: 'admin',
      label: 'Equipe',
      to: '/admin/team',
      roles: ['owner', 'superadmin'],
      order: 80,
    },
    {
      area: 'admin',
      label: 'Configurações',
      to: '/admin/settings',
      roles: ['owner', 'superadmin'],
      order: 85,
    },
    { area: 'admin', label: 'Meu perfil', to: '/account', roles: [...everyone], order: 90 },
    { area: 'platform', label: 'Meu perfil', to: '/account', roles: ['superadmin'], order: 90 },
  ],
})
