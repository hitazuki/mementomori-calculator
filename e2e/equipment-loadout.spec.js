import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort())
  await page.addInitScript(() => localStorage.setItem('mmt-calc-current-view', 'equipmentLoadout'))
  await page.goto('./', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: '换装对比' })).toBeVisible()
})

test('shares conditions across views and applies set effects after editing', async ({ page }) => {
  await page.getByText('装备分析共用条件', { exact: true }).click()
  const editors = page.locator('.loadout-editor')
  for (const [editor, slot] of [[0, '武器'], [0, '手部防具'], [0, '腿部防具'], [1, '武器']]) {
    const gear = editors.nth(editor).getByRole('group', { name: slot, exact: true })
    const level = gear.getByLabel('装备等级')
    await expect(level).toHaveValue('500')
    await expect(gear.getByLabel('强化等级')).toHaveValue('500')
    await level.selectOption('470')
  }
  await page.getByLabel('角色等级', { exact: true }).fill('470')
  const cards = page.locator('.loadout-results')
  await expect(cards.locator('[data-stat="atk"] output')).toHaveText('-1.26%')
  await expect(cards.locator('[data-stat="physEhp"] output')).toHaveText('+12.33%')
  await page.getByText('展开属性明细', { exact: true }).click()
  const crit = page.locator('.loadout-table tr').filter({ has: page.getByRole('rowheader', { name: '暴击', exact: true }) })
  await expect(crit.getByRole('cell')).toHaveText(['2,607,475', '2,631,735', '+24,260'])
  const sideB = page.locator('.loadout-editor').last()
  await expect(sideB).toContainText('耐力 +30%')
  await sideB.getByRole('button', { name: '复制 A 到 B' }).click()
  await expect(cards.locator('[data-stat="atk"] output')).toHaveText('0%')
  await expect(sideB).not.toContainText('耐力 +30%')
  await sideB.getByRole('group', { name: '饰品' }).getByLabel('装备系列').selectOption('14')
  await expect(sideB).toContainText('梅塔特隆套装 ×3')
  await expect(cards.locator('[data-stat="magEhp"] output')).not.toHaveText('0%')
  await page.locator('.sidebar').getByText('装备升级收益分析', { exact: true }).click()
  await page.getByText('调整参数与方案', { exact: true }).click()
  await expect(page.getByLabel('角色等级', { exact: true })).toHaveValue('470')
})

test.describe('mobile loadout', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('fits both editors and copies equipment by touch', async ({ page }) => {
    await expect(page.locator('.loadout-editor')).toHaveCount(2)
    await page.getByRole('button', { name: '复制 A 到 B' }).tap()
    await expect(page.locator('[data-stat="atk"] output')).toHaveText('0%')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
