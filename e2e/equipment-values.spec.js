import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort())
  await page.addInitScript(() => localStorage.setItem('mmt-calc-current-view', 'equipmentValues'))
  await page.goto('./', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: '装备等级数值对照' })).toBeVisible()
})

test('compares same-tier values and retains zoom and legend selection', async ({ page }) => {
  const plot = page.locator('.equipment-values-chart canvas').first()
  const tooltip = page.locator('.equipment-values-tooltip')
  const inspectLeftTier = async () => {
    await plot.hover({ position: { x: 69, y: 130 } })
    await expect(tooltip).toBeVisible()
  }
  const metric = page.getByLabel('数值指标')
  await inspectLeftTier()
  const hoverLevel = tooltip.locator('thead th').nth(1)
  const target = tooltip.locator('[data-target-value]')
  await expect(hoverLevel).toHaveText('Lv 240')
  await expect(tooltip.locator('tbody tr')).toHaveCount(5)
  await expect(tooltip).toContainText('52,342')
  await expect(target).toContainText('≥')
  const higherTarget = await target.textContent()
  const plotHeight = (await plot.boundingBox()).height
  await plot.hover({ position: { x: 69, y: plotHeight - 110 } })
  await expect(hoverLevel).toHaveText('Lv 240')
  await expect(target).not.toHaveText(higherTarget)
  await expect(tooltip.locator('[data-match-level]').first()).toHaveText(/^[0-9]+$/)

  await metric.selectOption('reinforced')
  await inspectLeftTier()
  await expect(tooltip).toContainText('310,607.90')
  await metric.selectOption('potential')
  await inspectLeftTier()
  await expect(tooltip).toContainText('65,573')
  await metric.selectOption('base')
  await page.getByLabel('装备部位').selectOption('accessory')
  await inspectLeftTier()
  await expect(page.getByRole('heading', { name: '弱化效果抗性 · 基础值' })).toBeVisible()
  await expect(tooltip).toContainText('26,171')

  await plot.click({ position: { x: 28, y: 12 } })
  await inspectLeftTier()
  await expect(tooltip).not.toContainText('巴力套装')
  await expect(tooltip).toContainText('汉尼尔套装')

  const bounds = await plot.boundingBox()
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 130)
  await page.mouse.wheel(0, -500)
  await inspectLeftTier()
  await expect(hoverLevel).not.toHaveText('Lv 240')
  const zoomedLevel = await hoverLevel.textContent()
  await metric.selectOption('potential')
  await page.getByLabel('装备部位').selectOption('head')
  await inspectLeftTier()
  await expect(hoverLevel).toHaveText(zoomedLevel)
  await expect(tooltip).not.toContainText('巴力套装')
})

test('uses the same available width as the upgrade chart on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  const comparison = page.locator('.equipment-values-panel')
  await expect.poll(() => comparison.evaluate(panel => panel.getBoundingClientRect().width)).toBeGreaterThan(1180)
  const comparisonBounds = await comparison.boundingBox()
  await page.locator('.sidebar').getByText('装备升级收益分析', { exact: true }).click()
  const upgrade = page.locator('.upgrade-chart-card')
  await expect(upgrade).toBeVisible()
  const upgradeBounds = await upgrade.boundingBox()
  expect(comparisonBounds.x).toBeCloseTo(upgradeBounds.x)
  expect(comparisonBounds.width).toBeCloseTo(upgradeBounds.width)
})

test.describe('mobile gear comparison', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tapping a gear tier opens its comparison', async ({ page }) => {
    const plot = page.locator('.equipment-values-chart canvas').first()
    await plot.tap({ position: { x: 69, y: 130 } })
    const tooltip = page.locator('.equipment-values-tooltip')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('Lv 240')
    await expect(tooltip).toContainText('52,342')
    await expect(tooltip.locator('[data-target-value]')).toContainText('≥')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
