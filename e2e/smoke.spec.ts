import { expect, test } from '@playwright/test'

test('landing carrega com CTA e SEO', async ({ page }) => {
  await page.goto('/inicio')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Criar minha loja' }).first()).toBeVisible()
  await expect(page).toHaveTitle(/Make Your Burger/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/)
})

test('banner de consentimento aparece e some após escolha', async ({ page }) => {
  await page.goto('/inicio')
  const banner = page.getByRole('region', { name: 'Sua privacidade' })
  await expect(banner).toBeVisible()
  await banner.getByRole('button', { name: 'Recusar opcionais' }).click()
  await expect(banner).toBeHidden()
  await page.reload()
  await expect(banner).toBeHidden()
})

test('páginas legais exibem aviso de modelo', async ({ page }) => {
  for (const path of ['/termos', '/privacidade', '/cookies']) {
    await page.goto(path)
    await expect(page.getByRole('note')).toContainText('revisar com advogado')
  }
})

test('rota inexistente de página mostra 404 amigável', async ({ page }) => {
  await page.goto('/erro')
  await expect(page.getByRole('heading', { name: /Erro inesperado/ })).toBeVisible()
})
