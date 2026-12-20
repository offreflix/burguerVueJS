<template>
  <div v-if="isSuper" class="picker card">
    <UiField label="Loja em gestão (superadmin)" hint="Escolha a loja que deseja administrar.">
      <template #default="{ id, describedBy }">
        <select
          :id="id"
          class="control"
          :aria-describedby="describedBy"
          :value="account.activeTenantId ?? ''"
          @change="onChange"
        >
          <option value="">Selecione…</option>
          <option v-for="t in account.tenants" :key="t.id" :value="t.id">
            {{ t.name }} ({{ t.slug }})
          </option>
        </select>
      </template>
    </UiField>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import UiField from '@/components/ui/UiField.vue'
import { useSessionStore } from '@/stores/session'
import { useAuthAccountStore } from '../stores/authAccount'

const emit = defineEmits<{ change: [id: string | null] }>()
const account = useAuthAccountStore()
const session = useSessionStore()
const isSuper = computed(() => session.role === 'superadmin')

onMounted(() => void account.loadTenants())

function onChange(e: Event) {
  const v = (e.target as HTMLSelectElement).value || null
  account.setActiveTenant(v)
  emit('change', v)
}
</script>

<style scoped>
.picker {
  padding: 1rem;
  max-width: 28rem;
  margin-bottom: 1rem;
}
</style>
