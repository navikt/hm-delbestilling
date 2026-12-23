import axe from 'axe-core'

import test, { expect, type Page } from '@playwright/test'

declare global {
  interface Window {
    axe: typeof axe
  }
}

async function expectNoA11yViolations(page: Page) {
  await page.addScriptTag({ content: axe.source })
  const violations = await page.evaluate(async () => {
    const { violations } = await window.axe.run('main')
    return violations.map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }))
  })

  expect(violations).toEqual([])
}

async function expectMainContentFocusTarget(page: Page) {
  const mainContent = page.locator('#maincontent')
  await expect(mainContent).toHaveCount(1)
  await expect(mainContent).toHaveAttribute('tabindex', '-1')
  await mainContent.focus()
  await expect(mainContent).toBeFocused()
}

test('happy path', async ({ page }) => {
  await test.step('Naviger til delbestilling', async () => {
    await page.goto('/')
    await expectMainContentFocusTarget(page)
    await expect(page).toHaveTitle(/Delbestilling/)
    await expectNoA11yViolations(page)
  })

  await test.step('Slå opp hjelpemiddel', async () => {
    await page.getByTestId('input-artnr').fill('301996')
    await page.getByTestId('button-oppslag-submit').click()
    await page.getByTestId('input-serienr').fill('123456')
    await page.getByRole('button', { name: 'Vis deler' }).click()
  })

  await test.step('Forvent at hjelpemiddel er funnet og velg del', async () => {
    await expect(page.getByTestId('hjelpemiddel-navn')).toHaveText('Bestilling til Minicrosser X2 4W 15 km/t')
    await expectMainContentFocusTarget(page)
    await expectNoA11yViolations(page)

    const hjul = 'Hjul ers Minicrosser X 2,50-3,70-8" luft grovmønstret'
    await page.getByRole('button', { name: 'Hjul', exact: true }).click()
    await page.getByRole('button', { name: `Vis bildegalleri for ${hjul}` }).click()
    await expect(page.getByRole('dialog', { name: hjul })).toBeVisible()
    const firstThumbnail = page.getByRole('button', { name: `Vis bilde 1 av 2: ${hjul}` })
    const secondThumbnail = page.getByRole('button', { name: `Vis bilde 2 av 2: ${hjul}` })
    await expect(firstThumbnail).toHaveAttribute('aria-pressed', 'true')
    await expect(firstThumbnail.locator(':scope > div')).toHaveCSS('border-width', '4px')
    await expect(secondThumbnail).toHaveAttribute('aria-pressed', 'false')
    await expect(secondThumbnail.locator(':scope > div')).toHaveCSS('border-width', '2px')
    await secondThumbnail.click()
    await expect(firstThumbnail).toHaveAttribute('aria-pressed', 'false')
    await expect(secondThumbnail).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')

    await page.locator('button', { hasText: 'Bestill' }).first().click()
  })

  await test.step('Forvent at delkategorier vises og velg å legge til flere deler', async () => {
    await expect(page.locator('#deler')).toHaveText('Deler lagt til i bestillingen')
    await expectMainContentFocusTarget(page)
    await page.locator('button', { hasText: 'Legg til flere deler' }).click()
    const searchField = page.getByRole('searchbox', { name: 'Søk' })
    await expect(searchField).toBeVisible()
    const searchStatus = page.getByRole('status')
    await expect(searchStatus).toHaveText('9 treff')
    await searchField.fill('no-such-part')
    await expect(searchStatus).toHaveText('Ingen treff.')
    await searchField.fill('')
    await expect(searchStatus).toHaveText('9 treff')
    await expectNoA11yViolations(page)
  })

  await test.step("Sorter på 'Batterilader' kategorien og klikk 'Bestill'", async () => {
    await page.getByRole('button', { name: 'Batterilader', exact: true }).click()
    await page.locator('button', { hasText: 'Bestill' }).first().click()
    await expectNoA11yViolations(page)
  })

  await test.step('Velg levering og send inn', async () => {
    await page.getByTestId('levering-xk-lager').check()
    await page.locator('button', { hasText: 'Send inn bestilling' }).click()
    await expect(page.getByText('Bestillingen ble sendt inn.')).toBeVisible()
    await expectMainContentFocusTarget(page)
    await expectNoA11yViolations(page)
  })
})
