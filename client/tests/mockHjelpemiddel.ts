import type { http, HttpResponse } from 'msw'
import type { SetupWorker } from 'msw/browser'

import { expect, type Page } from '@playwright/test'

import type { OppslagRequest } from '../src/types/HttpTypes'
import type { Del, Hjelpemiddel } from '../src/types/Types'

declare global {
  interface Window {
    msw: {
      worker: SetupWorker
      http: typeof http
      HttpResponse: typeof HttpResponse
      started: boolean
    }
  }
}

const lagDel = (navn: string, hmsnr: string, kategori: string): Del => ({
  navn,
  hmsnr,
  levArtNr: null,
  imgs: [],
  kategori,
  maksAntall: 4,
  defaultAntall: 1,
  lagerstatus: {
    organisasjons_id: 263,
    organisasjons_navn: '*05 Oppland',
    artikkelnummer: hmsnr,
    minmax: true,
    tilgjengelig: 10,
    antallDelerPåLager: 10,
  },
  kilde: 'MOCK',
  erReservedel: true,
  erTilbehør: false,
})

const hjelpemiddel: Hjelpemiddel = {
  navn: 'Minicrosser X2 4W 15 km/t',
  hmsnr: '301996',
  deler: [
    {
      ...lagDel('Hjul', '123456', 'Hjul'),
      imgs: [
        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="10" height="10"%3E%3C/svg%3E',
        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="10" height="10"%3E%3C/svg%3E',
      ],
    },
    lagDel('Batteri', '234567', 'Batteri'),
    lagDel('Batterilader', '345678', 'Batterilader'),
  ],
  antallDagerSidenSistBatteribestilling: null,
  erInnenforGaranti: false,
  antallÅrGaranti: false,
}

export async function mockHjelpemiddel(page: Page) {
  await expect.poll(() => page.evaluate(() => window.msw?.started)).toBe(true)
  await page.evaluate((mock) => {
    const { worker, http, HttpResponse } = window.msw
    worker.use(
      http.get('/hjelpemidler/delbestilling/public/api/hjelpemidler/301996', () =>
        HttpResponse.json({
          hjelpemiddel: {
            navn: mock.navn,
            hmsnr: mock.hmsnr,
            isokode: '122306',
            erSerienrStyrt: true,
          },
        })
      ),
      http.post<never, OppslagRequest>(
        '/hjelpemidler/delbestilling/api/hjelpemidler/301996/deler',
        async ({ request }) => {
          const { serienr } = await request.json()
          return HttpResponse.json({
            hjelpemiddel: {
              ...mock,
              antallDagerSidenSistBatteribestilling: serienr === '123456' ? 30 : null,
            },
            piloter: [],
          })
        }
      )
    )
  }, hjelpemiddel)
}
