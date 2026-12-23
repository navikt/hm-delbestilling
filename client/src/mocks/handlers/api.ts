import { StatusCodes } from 'http-status-codes'
import { delay, http, HttpResponse, JsonBodyType } from 'msw'

import delBestillingMock from '../../services/delbestilling-mock.json'
import dellisteMock from '../../services/delliste-mock.json'
import { DELBESTILLING_API_PATH, DELBESTILLING_PUBLIC_API_PATH } from '../../services/rest'
import {
  BestillerepostResponse,
  DelbestillingFeil,
  DelbestillingRequest,
  DelbestillingResponse,
  DellisteResponse,
  DelOppslagFeil,
  DelOppslagFeilResponse,
  DelOppslagResponse,
  OppslagFeil,
  OppslagRequest,
  OppslagRequestUtenSerienr,
  OppslagResponse,
  OppslagResponseUtenDeler,
  TilgjengeligeHjelpemidlerResponse,
  XKLagerResponse,
} from '../../types/HttpTypes'
import { Del, DelbestillingSak, Ordrestatus } from '../../types/Types'
import { isLocal } from '../../utils/utils'
import hjelpemiddel301996 from '../data/hjelpemiddel-301996.json'
import hjelpemiddel301996UtenDeler from '../data/hjelpemiddel-301996-uten-deler.json'
import { getMockState, HjelpemiddelOppslagScenario, setSisteOppslagBatteri } from '../mockState'

let tidligereBestillinger = delBestillingMock as unknown as DelbestillingSak[]
let tidligereBestillingerKommune = delBestillingMock as unknown as DelbestillingSak[]
let sisteBestillerepost: string | null = 'tekniker@nav.no'

const API_PATH = isLocal() ? DELBESTILLING_API_PATH : DELBESTILLING_PUBLIC_API_PATH

// Fixturen for 301996 gir stabile data lokalt og i Playwright. I dev-ekstern går alle oppslag mot backend.
const brukFixture = isLocal()

const hjelpemiddelOppslagFeilrespons = <T extends JsonBodyType>(scenario: HjelpemiddelOppslagScenario) => {
  if (scenario === 'FOR_MANGE_OPPSLAG') {
    throw new HttpResponse('Too many requests', { status: StatusCodes.TOO_MANY_REQUESTS })
  }
  if (scenario !== 'NORMAL') {
    return HttpResponse.json<T>({ hjelpemiddel: undefined, feil: scenario, piloter: [] } as unknown as T, {
      status: StatusCodes.NOT_FOUND,
    })
  }
  return undefined
}

const medBatterioverstyring = (oppslag: OppslagResponse): OppslagResponse => {
  setSisteOppslagBatteri(oppslag.hjelpemiddel?.antallDagerSidenSistBatteribestilling)
  const overstyring = getMockState().antallDagerSidenSistBatteribestilling
  if (overstyring === undefined || !oppslag.hjelpemiddel) {
    return oppslag
  }
  return {
    ...oppslag,
    hjelpemiddel: { ...oppslag.hjelpemiddel, antallDagerSidenSistBatteribestilling: overstyring },
  }
}

const innsendingFeilStatus: Partial<Record<DelbestillingFeil, number>> = {
  [DelbestillingFeil.INGET_UTLÅN]: StatusCodes.NOT_FOUND,
  [DelbestillingFeil.BRUKER_IKKE_FUNNET]: StatusCodes.NOT_FOUND,
  [DelbestillingFeil.KAN_IKKE_BESTILLE]: StatusCodes.NOT_FOUND,
  [DelbestillingFeil.LAGERENHET_IKKE_FUNNET]: StatusCodes.NOT_FOUND,
  [DelbestillingFeil.UGYLDIG_DEL]: StatusCodes.BAD_REQUEST,
}

const apiHandlers = [
  http.post<{ hmsnr: string }, OppslagRequest, OppslagResponse>(
    `${DELBESTILLING_API_PATH}/hjelpemidler/:hmsnr/deler`,
    async ({ request, params }) => {
      const { serienr, brukernr } = await request.json()
      const hmsnr = params['hmsnr']

      await delay(250)

      const feilrespons = hjelpemiddelOppslagFeilrespons<OppslagResponse>(getMockState().hjelpemiddelOppslag)
      if (feilrespons) {
        return feilrespons
      }

      if (brukFixture && hmsnr === hjelpemiddel301996.hjelpemiddel.hmsnr) {
        return HttpResponse.json(medBatterioverstyring(hjelpemiddel301996 as unknown as OppslagResponse))
      }

      const response = await fetch(`${API_PATH}/oppslag-ekstern-dev-deler`, {
        method: 'POST',
        body: JSON.stringify({ hmsnr, serienr, brukernr }),
        headers: {
          'Content-Type': 'application/json',
        },
      })

      return HttpResponse.json(medBatterioverstyring(await response.json()), { status: response.status })
    }
  ),
  http.get<{ hmsnr: string }, {}, OppslagResponseUtenDeler>(
    `${DELBESTILLING_PUBLIC_API_PATH}/hjelpemidler/:hmsnr`,
    async ({ params }) => {
      const hmsnr = params['hmsnr']

      await delay(250)

      // Oppslag på kun hmsnr sjekker grunndata, ikke utlån. Utlån sjekkes først når serienr/brukernr er oppgitt.
      const scenario = getMockState().hjelpemiddelOppslag
      const feilrespons =
        scenario === OppslagFeil.INGET_UTLÅN
          ? undefined
          : hjelpemiddelOppslagFeilrespons<OppslagResponseUtenDeler>(scenario)
      if (feilrespons) {
        return feilrespons
      }

      if (brukFixture && hmsnr === hjelpemiddel301996UtenDeler.hjelpemiddel.hmsnr) {
        return HttpResponse.json(hjelpemiddel301996UtenDeler as unknown as OppslagResponseUtenDeler)
      }

      const response = await fetch(`${API_PATH}/oppslag-ekstern-dev-hjelpemiddel`, {
        method: 'POST',
        body: JSON.stringify({ hmsnr }),
        headers: {
          'Content-Type': 'application/json',
        },
      })

      return HttpResponse.json(await response.json(), { status: response.status })
    }
  ),

  http.get<{}, {}, DelOppslagResponse | DelOppslagFeilResponse>(
    `${DELBESTILLING_API_PATH}/deler/oppslag`,
    async ({ request }) => {
      const query = new URL(request.url).searchParams
      const hmsnr = query.get('hmsnr')
      const levArtNr = query.get('levArtNr')
      const hjelpemiddelHmsnr = query.get('hjelpemiddelHmsnr')

      await delay(250)

      const scenario = getMockState().delOppslag

      if (scenario === 'SERVERFEIL') {
        throw new HttpResponse('Internal server error', { status: StatusCodes.INTERNAL_SERVER_ERROR })
      }

      if (scenario === 'FOR_MANGE_OPPSLAG') {
        throw new HttpResponse('Too many requests', { status: StatusCodes.TOO_MANY_REQUESTS })
      }

      // Speiler backend: hovedprodukt gir ER_HJELPEMIDDEL, kjent del gir delen, ellers ukjent del med standard maks.
      const { hjelpemiddel } = hjelpemiddel301996
      if (scenario === 'ER_HJELPEMIDDEL' || (brukFixture && hmsnr === hjelpemiddel.hmsnr)) {
        return HttpResponse.json(
          { feil: DelOppslagFeil.ER_HJELPEMIDDEL, hjelpemiddelnavn: hjelpemiddel.navn },
          { status: StatusCodes.UNPROCESSABLE_ENTITY }
        )
      }

      if (brukFixture && hjelpemiddelHmsnr === hjelpemiddel.hmsnr) {
        const del = (hjelpemiddel.deler as Del[]).find((d) => (hmsnr ? d.hmsnr === hmsnr : d.levArtNr === levArtNr))
        return HttpResponse.json(del ? { del, maksAntall: del.maksAntall } : { del: null, maksAntall: 4 })
      }

      const response = await fetch(`${API_PATH}/oppslag-ekstern-dev-del`, {
        method: 'POST',
        body: JSON.stringify({ hjelpemiddelHmsnr, hmsnr, levArtNr }),
        headers: {
          'Content-Type': 'application/json',
        },
      })

      return HttpResponse.json(await response.json(), { status: response.status })
    }
  ),

  http.post<{}, DelbestillingRequest, DelbestillingResponse>(
    `${DELBESTILLING_API_PATH}/delbestilling`,
    async ({ request }) => {
      const { delbestilling } = await request.json()

      await delay(450)

      if (
        !delbestilling ||
        !delbestilling.deler ||
        !delbestilling.hmsnr ||
        (!delbestilling.serienr && !delbestilling.brukernr) ||
        !delbestilling.levering
      ) {
        throw new HttpResponse('Bad Request', { status: StatusCodes.BAD_REQUEST })
      }

      const id = delbestilling.id

      const scenario = getMockState().innsending
      const harBatteri = delbestilling.deler.some((delLinje) => delLinje.del.kategori === 'Batteri')

      // Batterikurs kreves bare når bestillingen inneholder batteri
      if (scenario !== 'NORMAL' && (scenario !== DelbestillingFeil.MANGLER_BATTERIKURS || harBatteri)) {
        return HttpResponse.json(
          {
            id,
            feil: scenario,
            saksnummer: null,
            delbestillingSak: null,
          },
          { status: innsendingFeilStatus[scenario] ?? StatusCodes.FORBIDDEN }
        )
      }

      const nyDelbestilling = {
        saksnummer: tidligereBestillinger.length + 1,
        delbestilling,
        opprettet: new Date().toISOString(),
        sistOppdatert: new Date().toISOString(),
        status: Ordrestatus.INNSENDT,
        oebsOrdrenummer: null,
      }

      // for mocking: anta at alle deler som ikke er minmax heller ikke er tilgjengelige på lager
      nyDelbestilling.delbestilling.deler = nyDelbestilling.delbestilling.deler.map((delLinje) => {
        delLinje.lagerstatusPåBestillingstidspunkt = {
          artikkelnummer: delLinje.del.hmsnr,
          minmax: delLinje.del.lagerstatus.minmax,
          antallDelerPåLager: delLinje.del.lagerstatus.minmax === false ? 0 : 10,
          organisasjons_id: 263,
          organisasjons_navn: '*05 Oppland',
          tilgjengelig: delLinje.del.lagerstatus.minmax === false ? 0 : 10,
        }

        return delLinje
      })

      tidligereBestillinger.push(nyDelbestilling)

      if (delbestilling.ukjenteDeler.length > 0 && delbestilling.epostTekniker) {
        sisteBestillerepost = delbestilling.epostTekniker
      }

      return HttpResponse.json(
        {
          id,
          feil: null,
          saksnummer: nyDelbestilling.saksnummer,
          delbestillingSak: nyDelbestilling,
        },
        { status: StatusCodes.CREATED }
      )
    }
  ),

  http.post<{}, {}, XKLagerResponse>(`${DELBESTILLING_API_PATH}/xk-lager`, async () => {
    await delay(250)
    return HttpResponse.json({ xkLager: getMockState().harXKLager })
  }),

  http.get<{}, {}, DelbestillingSak[]>(`${DELBESTILLING_API_PATH}/delbestilling`, async () => {
    await delay(250)
    return HttpResponse.json(tidligereBestillinger)
  }),

  http.get<{}, {}, DelbestillingSak[]>(`${DELBESTILLING_API_PATH}/delbestilling/kommune`, async () => {
    await delay(250)
    return HttpResponse.json(tidligereBestillingerKommune)
  }),
  http.get<{}, {}, DellisteResponse>(`${DELBESTILLING_API_PATH}/deler`, async () => {
    await delay(250)
    return HttpResponse.json(dellisteMock)
  }),

  http.get<{}, {}, BestillerepostResponse>(`${DELBESTILLING_API_PATH}/delbestilling/bestillerepost`, async () => {
    await delay(250)
    return HttpResponse.json({ epost: sisteBestillerepost })
  }),
]

export default apiHandlers
