<template>
  <div class="groups">
    <p v-if="!groups.length" class="empty">
      Nenhum grupo. Adicione "Ponto da carne", "Adicionais"…
    </p>
    <fieldset v-for="(g, i) in groups" :key="g.id" class="group">
      <legend>Grupo {{ i + 1 }}</legend>
      <div class="row">
        <UiField label="Nome do grupo" :error="errors[`group.${i}.name`]" required>
          <template #default="{ id, describedBy, invalid }">
            <input
              :id="id"
              v-model="g.name"
              class="control"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
              maxlength="60"
            />
          </template>
        </UiField>
        <UiField label="Mínimo" :error="errors[`group.${i}.min`]" hint="0 = opcional">
          <template #default="{ id, describedBy, invalid }">
            <input
              :id="id"
              v-model.number="g.min"
              class="control num"
              type="number"
              min="0"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
            />
          </template>
        </UiField>
        <UiField label="Máximo" :error="errors[`group.${i}.max`]" hint="1 = escolha única">
          <template #default="{ id, describedBy, invalid }">
            <input
              :id="id"
              v-model.number="g.max"
              class="control num"
              type="number"
              min="1"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
            />
          </template>
        </UiField>
      </div>
      <p v-if="errors[`group.${i}.options`]" class="err" role="alert">
        {{ errors[`group.${i}.options`] }}
      </p>
      <ul class="opts">
        <li v-for="(o, j) in g.options" :key="o.id" class="opt">
          <input
            v-model="o.name"
            class="control"
            :aria-label="`Nome da opção ${j + 1} do grupo ${g.name || i + 1}`"
            :aria-invalid="!!errors[`group.${i}.option.${j}.name`] || undefined"
            placeholder="Nome (ex.: Bacon)"
            maxlength="60"
          />
          <MoneyInput
            :model-value="o.priceCents"
            :aria-label="`Preço extra da opção ${o.name || j + 1}`"
            :invalid="!!errors[`group.${i}.option.${j}.price`]"
            @update:model-value="o.priceCents = $event"
          />
          <label class="check"> <input v-model="o.available" type="checkbox" /> Disp. </label>
          <UiButton
            variant="ghost"
            size="sm"
            :aria-label="`Remover opção ${o.name || j + 1}`"
            @click="g.options.splice(j, 1)"
            >✕</UiButton
          >
        </li>
      </ul>
      <div class="actions">
        <UiButton variant="secondary" size="sm" @click="g.options.push(newOption())">
          + Opção
        </UiButton>
        <UiButton
          variant="ghost"
          size="sm"
          :disabled="i === 0"
          :aria-label="`Subir grupo ${g.name || i + 1}`"
          @click="move(i, -1)"
          >↑</UiButton
        >
        <UiButton
          variant="ghost"
          size="sm"
          :disabled="i === groups.length - 1"
          :aria-label="`Descer grupo ${g.name || i + 1}`"
          @click="move(i, 1)"
          >↓</UiButton
        >
        <UiButton variant="destructive" size="sm" @click="groups.splice(i, 1)">
          Remover grupo
        </UiButton>
      </div>
    </fieldset>
    <UiButton variant="secondary" @click="groups.push(newGroup())">+ Grupo de opções</UiButton>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiField } from '@/components/ui'
import type { OptionGroup } from '@/domain'
import { newGroup, newOption, type Errors } from '../logic'
import MoneyInput from './MoneyInput.vue'

const groups = defineModel<OptionGroup[]>({ required: true })
defineProps<{ errors: Errors }>()

function move(i: number, d: -1 | 1) {
  const j = i + d
  const [g] = groups.value.splice(i, 1)
  groups.value.splice(j, 0, g!)
}
</script>

<style scoped>
.groups,
.group {
  display: grid;
  gap: 0.75rem;
}
.group {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.75rem;
  min-width: 0;
}
.row {
  display: grid;
  grid-template-columns: 1fr 5.5rem 5.5rem;
  gap: 0.5rem;
}
.opts {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.375rem;
}
.opt {
  display: grid;
  grid-template-columns: 1fr 7rem auto auto;
  gap: 0.375rem;
  align-items: center;
}
.check {
  font-size: 0.8125rem;
  display: flex;
  gap: 0.25rem;
  align-items: center;
}
.actions {
  display: flex;
  gap: 0.375rem;
  flex-wrap: wrap;
}
.empty,
.err {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.err {
  color: var(--destructive);
}
</style>
