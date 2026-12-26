import { expect, test, type Page } from '@playwright/test'

async function openAvocado(page: Page) {
  await page.getByRole('button', { name: /^Kitchen stock/ }).click()
  await page.getByRole('button', { name: /^Avocado / }).click()
  return page.getByRole('dialog', { name: 'Avocado' })
}

async function checkToast(page: Page, available: boolean) {
  const toast = page.getByRole('button', { name: /Avocado toast/ })
  await expect(toast).toBeVisible()
  await expect(toast.getByText('Unavailable')).toHaveCount(available ? 0 : 1)
  await toast.click()
  const detail = page.getByRole('dialog', { name: 'Avocado toast' })
  await expect(detail.locator('.badge')).toHaveText(available ? 'In stock' : 'Unavailable')
  const row = detail.locator('.recipe').filter({ hasText: 'Avocado' })
  await expect(row.locator('span')).toHaveText(['Avocado', '90 g', available ? '90 g' : '60 g'])
  await detail.getByRole('button', { name: 'Close' }).click()
}

test('offline restock survives a cold page reopen with matching history and availability', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false)
  await checkToast(page, false)

  const ledger = await openAvocado(page)
  await expect(ledger.getByText('History (0)')).toBeVisible()
  await ledger.getByRole('spinbutton').fill('30')
  await ledger.getByPlaceholder('Reason for change').fill('Morning delivery')
  await ledger.getByRole('button', { name: 'Save restock' }).click()
  await expect(ledger.getByRole('status')).toContainText('New balance: 90 g')
  const entry = ledger.locator('.entry')
  await expect(entry).toHaveCount(1)
  await expect(entry.locator('b')).toHaveText(['Restock', '+30 g'])
  await expect(entry.getByText('Balance 90 g')).toBeVisible()
  await expect(entry.getByText('Morning delivery')).toBeVisible()
  const before = await entry.innerText()
  await ledger.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await checkToast(page, true)

  // Discard the page and all React state. Only the browser profile survives.
  await page.close()
  const reopened = await context.newPage()
  const response = await reopened.goto('/')
  expect(response?.fromServiceWorker()).toBe(true)
  expect(await reopened.evaluate(() => navigator.onLine)).toBe(false)
  await checkToast(reopened, true)
  const restored = await openAvocado(reopened)
  await expect(restored.locator('.balance strong')).toHaveText('90 g')
  await expect(restored.getByText('History (1)')).toBeVisible()
  await expect(restored.locator('.entry')).toHaveCount(1)
  expect(await restored.locator('.entry').innerText()).toBe(before)
})
