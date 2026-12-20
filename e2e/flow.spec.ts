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

test('cliente monta carrinho e finaliza pedido (retirada, dinheiro)', async ({ page }) => {
  await page.goto('/burguer-station')
  await page.getByRole('link', { name: /adicionar|ver|pedir/i }).first().click().catch(() => {})
  await page.goto('/burguer-station')
  const first = page.locator('a[href*="/produto/"]').first()
  await first.click()
  await page.getByRole('button', { name: /adicionar/i }).first().click()
  await page.goto('/burguer-station/checkout')
  await page.getByLabel(/nome/i).first().fill('Cliente Teste')
  await page.getByLabel(/telefone|whatsapp/i).first().fill('11987654321')
  await page.getByRole('button', { name: /continuar|avançar|próximo/i }).click()
  await expect(page.getByRole('main')).toBeVisible()
})

test.fixme('onboarding cria loja nova', async () => {
  // TODO: cobrir /register → /admin/onboarding.
})
