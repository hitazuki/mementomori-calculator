import { expect, test } from '@playwright/test'

for (const width of [1440, 390]) {
  test(`Fountain calculates and compares strategies at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort())
    await page.goto('./#fountain', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: '祈愿之泉派遣策略与收益' })).toBeVisible()

    const returns = page.getByRole('region', { name: '每日策略收益' }).getByRole('table')
    await expect(returns.getByRole('cell', { name: '331.82', exact: true })).toBeVisible()
    const comparison = page.getByRole('region', { name: '估值对比' }).getByRole('table')
    await expect(comparison.getByRole('cell', { name: '-8.94', exact: true })).toBeVisible()

    const board = page.getByRole('region', { name: '当前任务盘面' })
    await board.getByRole('combobox', { name: /^第 1 格/ }).selectOption('SSR-gold')
    await board.getByRole('combobox', { name: /^第 2 格/ }).selectOption('SSR-rune4')
    await expect(board.getByText('按当前策略刷新，预计净增 5.47 钻等价。')).toBeVisible()

    const chart = page.getByRole('region', { name: '每日道具产出' })
    await expect(chart.getByRole('listitem')).toHaveCount(6)
    const icon = chart.locator('img').first()
    await expect(icon).toHaveJSProperty('complete', true)
    expect(await icon.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
    await page.getByRole('button', { name: '估值 B', exact: true }).click()
    await expect(page.getByRole('group', { name: '估值 A', exact: true })).toHaveCount(0)
    await expect(page.getByRole('group', { name: '估值 B', exact: true }).getByRole('spinbutton', { name: '未鉴定符石Lv4' })).toHaveValue('0')
    await expect(returns.getByRole('cell', { name: '317.77', exact: true }).first()).toBeVisible()
    await expect(board.getByText('按当前策略刷新，预计净增 16.67 钻等价。')).toBeVisible()
    await page.getByRole('button', { name: '估值 A', exact: true }).click()

    const strategy = page.getByRole('combobox', { name: '派遣策略' })
    await strategy.selectOption('greedy')
    await expect(board.getByText('建议直接派遣所有任务。')).toBeVisible()

    await page.getByRole('checkbox', { name: '活动奖励 ×2' }).check()
    await expect(page.getByText('35.12', { exact: true })).toBeVisible()
    await page.getByText('固定概率', { exact: true }).first().click()
    const probability = page.getByRole('region', { name: '固定概率' }).getByRole('table')
    await expect(probability.getByRole('rowheader', { name: '钻石 ×120' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    const rune = page.getByRole('group', { name: '估值 A' }).getByRole('spinbutton', { name: '未鉴定符石Lv4' })
    await rune.fill('')
    await expect(rune).toHaveAttribute('aria-invalid', 'true')
    await expect(returns).toHaveCount(0)
    await rune.fill('18')
    await rune.fill('21')
    await expect(page.getByText('35.58', { exact: true })).toBeVisible()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(rune).toHaveValue('21')
    await expect(returns.getByRole('cell', { name: '333.09', exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })
}
