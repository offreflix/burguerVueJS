<template>
  <section class="hero" aria-labelledby="store-title">
    <div
      v-if="tenant.theme.cover"
      class="cover"
      :style="{ backgroundImage: `url(${tenant.theme.cover})` }"
      role="img"
      :aria-label="`Capa de ${tenant.name}`"
    />
    <div class="body">
      <img
        v-if="tenant.logo"
        :src="tenant.logo"
        :alt="`Logo ${tenant.name}`"
        class="logo"
        width="64"
        height="64"
      />
      <div class="meta">
        <h1 id="store-title">{{ tenant.name }}</h1>
        <p class="status">
          <UiBadge :tone="status.open ? 'success' : 'danger'">{{ status.label }}</UiBadge>
          <button
            type="button"
            class="link"
            :aria-expanded="showHours"
            @click="showHours = !showHours"
          >
            Horários
          </button>
        </p>
        <ul v-if="showHours" class="hours" aria-label="Horário de funcionamento">
          <li v-for="h in hours" :key="h.day">
            <span>{{ h.day }}</span><span>{{ h.text }}</span>
          </li>
        </ul>
        <p v-if="tenant.contact.address" class="addr">{{ tenant.contact.address }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { UiBadge } from '@/components/ui'
import type { Tenant } from '@/domain'
import { describeHours, getOpenStatus } from '../lib/hours'

const props = defineProps<{ tenant: Tenant }>()
const showHours = ref(false)
const status = computed(() => getOpenStatus(props.tenant))
const hours = computed(() => describeHours(props.tenant.hours))
</script>

<style scoped>
.hero {
  border-bottom: 1px solid var(--border);
}
.cover {
  height: 9rem;
  background-size: cover;
  background-position: center;
  background-color: var(--muted);
}
.body {
  display: flex;
  gap: 1rem;
  align-items: center;
  padding: 1rem 0;
}
.logo {
  width: 4rem;
  height: 4rem;
  border-radius: 1rem;
  object-fit: cover;
}
h1 {
  font-size: 1.5rem;
}
.status {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
}
.link {
  border: 0;
  background: transparent;
  color: var(--primary);
  font-size: 0.8125rem;
  text-decoration: underline;
}
.hours {
  list-style: none;
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  display: grid;
  gap: 0.125rem;
}
.hours li {
  display: flex;
  justify-content: space-between;
  gap: 1.5rem;
}
.addr {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
</style>
