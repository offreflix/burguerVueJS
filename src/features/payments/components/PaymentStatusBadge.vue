<template>
  <UiBadge :tone="STATUS_TONE[status]">{{ STATUS_LABEL[status] }}</UiBadge>
</template>

<script setup lang="ts">
import type { PaymentStatus } from '@/domain'
import { UiBadge } from '@/components/ui'
import { STATUS_LABEL, STATUS_TONE } from './paymentLabels'

defineProps<{ status: PaymentStatus }>()
</script>
