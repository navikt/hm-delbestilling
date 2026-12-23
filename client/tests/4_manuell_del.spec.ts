import test, { expect } from '@playwright/test'

import type { DelOppslagScenario } from '../src/mocks/mockState'

import { updateMockState } from './mockState'

test.beforeEach(async ({ page }) => {
  await page.goto('/hjelpemidler/delbestilling/deler?hmsnr=301996&serienr=123456')
  await expect(page.getByTestId('hjelpemiddel-navn')).toHaveText('Bestilling til Minicrosser X2 4W 15 km/t')
  await page.getByTestId('input-ukjent-del-beskrivelse').fill('En ukjent del')
})

test('hjelpemiddel kan ikke legges til som del, men et annet HMS-nr kan legges til etterpå', async ({ page }) => {
  await page.getByTestId('input-artnr').fill('301996')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })

  await expect(
    page.getByText(
      'Hmsnr 301996 er et hjelpemiddel (Minicrosser X2 4W 15 km/t), og kan derfor ikke legges til som en del'
    )
  ).toBeVisible()
  await expect(page).toHaveURL(/\/deler\?/)

  await page.getByTestId('input-artnr').fill('000000')
  await expect(page.getByText(/Hmsnr 301996 er et hjelpemiddel/)).not.toBeVisible()
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page).toHaveURL(/\/utsjekk/)
  await expect(page.getByText('En ukjent del')).toBeVisible()
  await expect(page.locator('main ul')).toHaveCount(1)
  await expect(page.getByRole('listitem').filter({ hasText: 'En ukjent del' })).toHaveCount(1)
  await expect(page.locator('dt').filter({ hasText: 'Beskriv kort' })).toBeVisible()
  await expect(page.locator('dd').filter({ hasText: 'En ukjent del' })).toBeVisible()
})

for (const [scenario, feilmelding] of [
  ['SERVERFEIL', 'Noe gikk feil med oppslag, prøv igjen senere'],
  ['FOR_MANGE_OPPSLAG', 'Du har gjort for mange oppslag. Vennligst vent litt og prøv igjen.'],
] satisfies [DelOppslagScenario, string][]) {
  test(`oppslagsfeil ${scenario} blokkerer tillegging og tillater nytt forsøk`, async ({ page }) => {
    await updateMockState(page, { delOppslag: scenario })
    await page.getByTestId('input-artnr').fill('000000')
    await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })

    await expect(page.getByText(feilmelding)).toBeVisible()
    await expect(page).toHaveURL(/\/deler\?/)

    await updateMockState(page, { delOppslag: 'NORMAL' })
    await page.getByTestId('input-artnr').fill('000001')
    await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
    await expect(page).toHaveURL(/\/utsjekk/)
  })
}

test('maksAntall fra deloppslag styrer antall-valg for manuelt oppgitt del', async ({ page }) => {
  await page.getByTestId('input-artnr').fill('022005')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page).toHaveURL(/\/utsjekk/)
  await expect(page.getByLabel('Antall').locator('option')).toHaveCount(2)
})

test('maksAntall fra deloppslag på lev.art.nr styrer antall-valg', async ({ page }) => {
  await page.getByRole('button', { name: 'Oppgi lev.art.nr i stedet' }).click()
  await page.getByTestId('input-levartnr').fill('1523-1107')
  await page.getByTestId('input-ukjent-del-beskrivelse').fill('Batteri')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click()
  await expect(page).toHaveURL(/\/utsjekk/)
  await expect(page.getByLabel('Antall').locator('option')).toHaveCount(2)
})

test('feil ved oppslag på lev.art.nr hindrer ikke bestilling', async ({ page }) => {
  await updateMockState(page, { delOppslag: 'SERVERFEIL' })
  await page.getByRole('button', { name: 'Oppgi lev.art.nr i stedet' }).click()
  await page.getByTestId('input-levartnr').fill('FEIL')
  await page.getByTestId('input-ukjent-del-beskrivelse').fill('En ukjent del')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click()
  await expect(page).toHaveURL(/\/utsjekk/)
  await expect(page.getByLabel('Antall').locator('option')).toHaveCount(4)
})

test('lev.art.nr kan fortsatt legges til uten HMS-oppslag etter avvist hjelpemiddel', async ({ page }) => {
  await page.getByTestId('input-artnr').fill('301996')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page.getByText(/Hmsnr 301996 er et hjelpemiddel/)).toBeVisible()

  await page.getByRole('button', { name: 'Oppgi lev.art.nr i stedet' }).click()
  await page.getByTestId('input-levartnr').fill('123456')
  await page.getByTestId('input-ukjent-del-beskrivelse').fill('En ukjent del')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page).toHaveURL(/\/utsjekk/)
})

for (const levArtNr of ['301996', ' 301996 ']) {
  test(`hjelpemiddelets HMS-nr avvises som lev.art.nr: "${levArtNr}"`, async ({ page }) => {
    await page.getByRole('button', { name: 'Oppgi lev.art.nr i stedet' }).click()
    const input = page.getByTestId('input-levartnr')
    await input.fill(levArtNr)
    await page.getByTestId('input-ukjent-del-beskrivelse').fill('En ukjent del')
    await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })

    const error = page.getByText(
      'Dette er HMS-nummeret til hjelpemiddelet du bestiller deler til. Vennligst fyll inn lev.art.nr. til delen du skal bestille i stedet.'
    )
    await expect(error).toBeVisible()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(page).toHaveURL(/\/deler\?/)

    await input.fill('DEL-123')
    await expect(error).not.toBeVisible()
    await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
    await expect(page).toHaveURL(/\/utsjekk/)
  })
}

test('endringer i handlekurven på utsjekk beholdes ved omlasting', async ({ page }) => {
  await page.getByTestId('input-artnr').fill('000000')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page).toHaveURL(/\/utsjekk/)

  await page.getByLabel('Antall').selectOption('3')
  await page.getByLabel('E-postadresse').fill('tekniker@e2e.no')
  await page.reload()

  await expect(page.getByLabel('Antall')).toHaveValue('3')
  await expect(page.getByLabel('E-postadresse')).toHaveValue('tekniker@e2e.no')
})

test('tilbake etter innsending åpner ikke den innsendte handlekurven igjen', async ({ page }) => {
  await page.getByTestId('input-artnr').fill('000000')
  await page.getByRole('button', { name: 'Bestill', exact: true }).last().click({ force: true })
  await expect(page).toHaveURL(/\/utsjekk/)
  await page.getByTestId('levering-xk-lager').check()
  await page.locator('button', { hasText: 'Send inn bestilling' }).click({ force: true })
  await expect(page.getByText('Bestillingen ble sendt inn.')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/\/deler\?/)
})
