import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import UiBadge from './UiBadge.vue'
import UiButton from './UiButton.vue'
import UiEmptyState from './UiEmptyState.vue'
import UiField from './UiField.vue'
import UiModal from './UiModal.vue'

describe('ui', () => {
  it('UiButton emite click e bloqueia quando loading', async () => {
    const w = mount(UiButton, { slots: { default: 'Salvar' } })
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
    await w.setProps({ loading: true })
    expect(w.attributes('disabled')).toBeDefined()
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.find('[role="status"]').exists()).toBe(true)
  })

  it('UiButton com `to` vira link', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<i/>' } }],
    })
    const w = mount(UiButton, { props: { to: '/' }, global: { plugins: [router] } })
    expect(w.element.tagName).toBe('A')
  })

  it('UiField associa label, hint e erro ao input', async () => {
    const w = mount(UiField, { props: { label: 'Nome', hint: 'Dica', modelValue: '' } })
    const input = w.find('input')
    expect(w.find('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-describedby')).toBeTruthy()
    await input.setValue('Ana')
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['Ana'])
    await w.setProps({ error: 'Obrigatório' })
    expect(w.find('[role="alert"]').text()).toBe('Obrigatório')
    expect(input.attributes('aria-invalid')).toBe('true')
  })

  it('UiBadge e UiEmptyState renderizam', () => {
    expect(
      mount(UiBadge, { props: { tone: 'success' }, slots: { default: 'ok' } }).classes(),
    ).toContain('t-success')
    const e = mount(UiEmptyState, { props: { title: 'Vazio', description: 'nada aqui' } })
    expect(e.text()).toContain('Vazio')
  })

  it('UiModal abre/fecha pelo v-model e rotula o diálogo', async () => {
    const w = mount(UiModal, {
      props: { modelValue: false, title: 'Confirmar' },
      slots: { default: 'corpo' },
    })
    const dialog = w.find('dialog')
    expect(dialog.attributes('aria-labelledby')).toBeTruthy()
    await w.setProps({ modelValue: true })
    expect((dialog.element as HTMLDialogElement).open).toBe(true)
    await w.find('button[aria-label="Fechar"]').trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([false])
  })
})
