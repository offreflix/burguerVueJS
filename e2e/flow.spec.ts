import { expect, test } from '@playwright/test'

// Fluxo principal. Specs que dependem de features ainda em construção ficam como fixme.

test('login demo (dono) chega ao painel', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel(/e-?mail/i).fill('owner@burguerstation.test')
  await page.getByLabel(/senha/i).fill('demo123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/admin/)
})

test('vitrine da loja demo abre', async ({ page }) => {
  await page.goto('/burguer-station')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByText(/page not found|não encontrada/i)).toHaveCount(0)
})

test.fixme('cliente monta carrinho e finaliza pedido', async () => {
  // TODO: depende do horário da loja demo (fecha fora do expediente); fixar o relógio ou abrir a loja no seed de teste.
})

test.fixme('onboarding cria loja nova', async () => {
  // TODO: cobrir /register → /admin/onboarding.
})
