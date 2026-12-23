import test, { expect, type Page } from '@playwright/test'

import { DelbestillingFeil } from '../src/types/HttpTypes'

import { initMockState, updateMockState } from './mockState'

// Utsjekk leser Date.now() for datogrensen. Settes etter oppslagene, fordi de ikke fullføres med fast klokke.
const settDatoForBatterikurs = (page: Page, dato: string) =>
  page.evaluate((tidspunkt) => {
    Date.now = () => tidspunkt
  }, Date.parse(dato))

test('batteri', async ({ page }) => {
  await test.step('Naviger til delbestilling med batteri byttet for 30 dager siden', async () => {
    await initMockState(page, { antallDagerSidenSistBatteribestilling: 30 })
    await page.goto('/')
    await expect(page).toHaveTitle(/Delbestilling/)
  })

  await test.step('Slå opp hjelpemiddel', async () => {
    await page.getByTestId('input-artnr').fill('301996')
    await page.getByTestId('button-oppslag-submit').click()
    await page.getByTestId('input-serienr').fill('123456')
    await page.getByRole('button', { name: 'Vis deler' }).click()
  })

  await test.step("Sorter på 'Batteri' kategorien og se at det ikke kan legges til", async () => {
    await expect(page.getByRole('button', { name: 'Batteri', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Batteri', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Bestill' })).toHaveCount(1)
    await expect(
      page
        .getByText(
          'Batteriene til dette hjelpemiddelet ble byttet for mindre enn ett år siden, og er innenfor garantitid. Det er derfor ikke mulig å bestille nye batterier via denne tjenesten. Ta kontakt med Nav hjelpemiddelsentral for å avklare om feilen dekkes av garantien.'
        )
        .first()
    ).toBeVisible()
  })

  await test.step('Slå opp hjelpemiddel som batteri ikke har blitt bestilt for', async () => {
    await updateMockState(page, { antallDagerSidenSistBatteribestilling: null })
    await page.getByRole('button', { name: 'Endre', exact: true }).click()
    await page.getByTestId('input-artnr').fill('301996')
    await page.getByTestId('button-oppslag-submit').click()
    await page.getByTestId('input-serienr').fill('500500')
    await page.getByRole('button', { name: 'Vis deler' }).click()
  })

  await test.step("Sorter på 'Batteri' kategorien og legg til batteri", async () => {
    await page.getByRole('button', { name: 'Batteri', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Bestill' })).toHaveCount(2)
    // Manuell bekreftelse av opplæring vises bare før batterikurset sjekkes automatisk fra 1. januar 2027.
    await settDatoForBatterikurs(page, '2026-12-31T12:00:00+01:00')
    await page.getByRole('button', { name: 'Bestill' }).first().click()
  })

  await test.step('Velg levering og prøv å send inn', async () => {
    await page.getByTestId('levering-serviceOppdrag').check()
    await page.locator('button', { hasText: 'Send inn bestilling' }).click()
  })

  await test.step('Forvent feil - fiks feil og send inn bestilling', async () => {
    await expect(page.getByText('Du må bekrefte at du har fått opplæring i å bytte disse batteriene.')).toBeVisible()
    await page.locator('#opplæring-batteri').check()
  })

  await test.step('Bekreftet opplæring vises fortsatt etter omlasting', async () => {
    await page.addInitScript((tidspunkt) => {
      Date.now = () => tidspunkt
    }, Date.parse('2026-12-31T12:00:00+01:00'))
    await page.reload()
    await expect(page.locator('#opplæring-batteri')).toBeChecked()
  })

  await test.step('Send inn bestilling', async () => {
    await page.locator('button', { hasText: 'Send inn bestilling' }).click()
    await expect(page.getByText('Bestillingen ble sendt inn.')).toBeVisible()
  })
})

test('batteri etter at batterikurset sjekkes automatisk', async ({ page, context }) => {
  await test.step('Naviger til delbestilling og la API-et svare at batterikurs mangler', async () => {
    await initMockState(page, { innsending: DelbestillingFeil.MANGLER_BATTERIKURS })
    await page.goto('/')
  })

  await test.step('Slå opp hjelpemiddel og legg til batteri', async () => {
    await page.getByTestId('input-artnr').fill('301996')
    await page.getByTestId('button-oppslag-submit').click()
    await page.getByTestId('input-serienr').fill('500500')
    await page.getByRole('button', { name: 'Vis deler' }).click()
    await page.getByRole('button', { name: 'Batteri', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Bestill' })).toHaveCount(2)
    await settDatoForBatterikurs(page, '2027-01-01T08:00:00+01:00')
    await page.getByRole('button', { name: 'Bestill' }).first().click()
  })

  await test.step('Send inn med tom samtykkeinformasjonskapsel og forvent feil om manglende batterikurs', async () => {
    await page.getByTestId('levering-serviceOppdrag').check()
    await expect(page.locator('#opplæring-batteri')).toHaveCount(0)
    await context.addCookies([{ name: 'navno-consent', value: '', url: new URL('/', page.url()).href }])

    const [response] = await Promise.all([
      page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === '/hjelpemidler/delbestilling/api/delbestilling' &&
          response.request().method() === 'POST'
      ),
      page.getByRole('button', { name: 'Send inn bestillingen' }).click(),
    ])
    expect(response.status()).toBe(403)
    await expect(
      page.getByText('Du må gjennomføre og registrere batterikurset før du kan bestille batterier.')
    ).toBeVisible()
  })
})
