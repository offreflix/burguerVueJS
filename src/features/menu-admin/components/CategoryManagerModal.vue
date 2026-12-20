<template>
  <UiModal
    :model-value="modelValue"
    title="Categorias"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p v-if="message" class="msg" role="status">{{ message }}</p>
    <ul class="list">
      <li v-for="(c, i) in store.categories" :key="c.id" class="item">
        <template v-if="editingId === c.id">
          <form class="editRow" novalidate @submit.prevent="saveEdit(c)">
            <UiField label="Nome" :error="errors.name" required>
              <template #default="{ id, describedBy }">
                <input
                  :id="id"
                  v-model="form.name"
                  class="control"
                  :aria-describedby="describedBy"
                  maxlength="60"
                />
              </template>
            </UiField>
            <div class="two">
              <UiField label="Vende a partir de" :error="errors.hours">
                <template #default="{ id }"
                  ><input :id="id" v-model="form.from" class="control" type="time"
                /></template>
              </UiField>
              <UiField label="Até">
                <template #default="{ id }"
                  ><input :id="id" v-model="form.to" class="control" type="time"
                /></template>
              </UiField>
            </div>
            <div class="actions">
              <UiButton type="submit" size="sm">Salvar</UiButton>
              <UiButton variant="ghost" size="sm" @click="editingId = null">Cancelar</UiButton>
            </div>
          </form>
        </template>
        <template v-else>
          <div class="info">
            <strong>{{ c.name }}</strong>
            <span class="muted">
              {{ store.productsByCategory.get(c.id)?.length ?? 0 }} produto(s)
              <template v-if="c.hours"> · {{ c.hours.from }}–{{ c.hours.to }}</template>
            </span>
          </div>
          <div class="actions">
            <label class="check"
              ><input
                type="checkbox"
                :checked="c.active"
                :aria-label="`Categoria ${c.name} ativa`"
                @change="toggle(c, ($event.target as HTMLInputElement).checked)"
              />
              Ativa</label
            >
            <UiButton
              variant="ghost"
              size="sm"
              :disabled="i === 0"
              :aria-label="`Subir ${c.name}`"
              @click="move(c, -1)"
              >↑</UiButton
            >
            <UiButton
              variant="ghost"
              size="sm"
              :disabled="i === store.categories.length - 1"
              :aria-label="`Descer ${c.name}`"
              @click="move(c, 1)"
              >↓</UiButton
            >
            <UiButton
              variant="secondary"
              size="sm"
              :aria-label="`Editar ${c.name}`"
              @click="startEdit(c)"
              >Editar</UiButton
            >
            <UiButton
              variant="destructive"
              size="sm"
              :aria-label="`Excluir ${c.name}`"
              @click="remove(c)"
              >Excluir</UiButton
            >
          </div>
        </template>
      </li>
    </ul>
    <form class="addRow" novalidate @submit.prevent="add">
      <UiField label="Nova categoria" :error="addError">
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="newName"
            class="control"
            placeholder="Ex.: Combos"
            maxlength="60"
            :aria-describedby="describedBy"
          />
        </template>
      </UiField>
      <UiButton type="submit">Adicionar</UiButton>
    </form>
  </UiModal>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { UiButton, UiField, UiModal } from '@/components/ui'
import type { Category } from '@/domain'
import { errorMessage } from '@/utils/errors'
import { validateCategory, type Errors } from '../logic'
import { useMenuAdminStore } from '../stores/menuAdmin'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()
const store = useMenuAdminStore()

const message = ref<string | null>(null)
const editingId = ref<string | null>(null)
const form = reactive({ name: '', from: '', to: '' })
const errors = ref<Errors>({})
const newName = ref('')
const addError = ref<string | undefined>()

async function guard(fn: () => Promise<unknown>) {
  message.value = null
  try {
    await fn()
  } catch (e) {
    message.value = errorMessage(e)
  }
}

async function add() {
  const errs = validateCategory({ name: newName.value })
  addError.value = errs.name
  if (errs.name) return
  await guard(async () => {
    await store.saveCategory({
      name: newName.value.trim(),
      order: store.categories.length + 1,
      active: true,
    })
    newName.value = ''
  })
}

function startEdit(c: Category) {
  editingId.value = c.id
  form.name = c.name
  form.from = c.hours?.from ?? ''
  form.to = c.hours?.to ?? ''
  errors.value = {}
}

async function saveEdit(c: Category) {
  const hours = form.from || form.to ? { from: form.from, to: form.to } : undefined
  errors.value = validateCategory({ name: form.name, hours })
  if (Object.keys(errors.value).length) return
  const { tenantId: _t, ...rest } = c
  await guard(async () => {
    await store.saveCategory({ ...rest, name: form.name.trim(), hours })
    editingId.value = null
  })
}

const toggle = (c: Category, active: boolean) => guard(() => store.setCategoryActive(c, active))
const move = (c: Category, d: -1 | 1) => guard(() => store.moveCategory(c, d))
const remove = (c: Category) =>
  guard(() => store.removeCategory(c)).then(() => {
    if (message.value) message.value = `${message.value} Mova ou exclua os produtos antes.`
  })
</script>

<style scoped>
.list {
  list-style: none;
  margin: 0 0 1rem;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}
.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.info {
  display: grid;
}
.muted {
  font-size: 0.8125rem;
  color: var(--muted-foreground);
}
.actions {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  flex-wrap: wrap;
}
.check {
  font-size: 0.8125rem;
  display: flex;
  gap: 0.25rem;
  align-items: center;
}
.editRow {
  display: grid;
  gap: 0.5rem;
  width: 100%;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}
.addRow {
  display: flex;
  gap: 0.5rem;
  align-items: end;
}
.addRow :deep(.uiField) {
  flex: 1;
}
.msg {
  color: var(--destructive);
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}
</style>
