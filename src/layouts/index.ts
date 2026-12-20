import type { Component } from 'vue'
import BlankLayout from './BlankLayout.vue'
import type { LayoutName } from '@/features/types'
import AdminLayout from './AdminLayout.vue'
import DefaultLayout from './DefaultLayout.vue'
import PlatformLayout from './PlatformLayout.vue'
import StoreLayout from './StoreLayout.vue'

export const layouts: Record<LayoutName, Component> = {
  default: DefaultLayout,
  store: StoreLayout,
  admin: AdminLayout,
  platform: PlatformLayout,
  blank: BlankLayout,
}
