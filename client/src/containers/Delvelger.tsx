import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'

import { PencilIcon } from '@navikt/aksel-icons'
import { BodyShort, Button, Heading, HStack, InfoCard, Loader, Stack, VStack } from '@navikt/ds-react'

import { Avstand } from '../components/Avstand'
import Content from '../components/Layout/Content'
import { CustomBox } from '../components/Layout/CustomBox'
import LeggTilDel from '../components/LeggTilDel'
import DebugPanel from '../components/DebugPanel/DebugPanel'
import useAuth from '../hooks/useAuth'
import { Del, Handlekurv, Hjelpemiddel, HjelpemiddelUtenDeler, Pilot, UkjentDel } from '../types/Types'
import { isProd } from '../utils/utils'
import rest from '../services/rest'
import { FeilmeldingInterface } from '../components/Feilmelding'
import { logOppslagFeil, logOppslagGjort } from '../utils/analytics/analytics'
import { OppslagFeil } from '../types/HttpTypes'

const Delvelger = () => {
  const [searchParams] = useSearchParams()
  const hmsnr = searchParams.get('hmsnr') ?? ''
  const serienr = searchParams.get('serienr') ?? undefined
  const brukernr = searchParams.get('brukernr') ?? undefined
  const [hjelpemiddel, setHjelpemiddel] = useState<Hjelpemiddel | undefined>(undefined)
  const [piloter, setPiloter] = useState<Pilot[]>([])
  const [slårOppDeler, setSlårOppDeler] = useState(false)
  const [feilmelding, setFeilmelding] = useState<FeilmeldingInterface | undefined>()
  const sisteBestillerepostRef = useRef<Promise<string | null>>(Promise.resolve(null))

  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleBestill = async (hjelpemiddel: Hjelpemiddel, del: Del) => {
    const epostTekniker = await sisteBestillerepostRef.current

    // TODO
    const handlekurv: Handlekurv = {
      id: uuidv4(),
      serienr,
      brukernr,
      hjelpemiddel,
      deler: [{ del, antall: del.defaultAntall }],
      ukjenteDeler: [],
      levering: undefined,
      harOpplæringPåBatteri: undefined,
      epostTekniker,
      piloter,
    }

    navigate('/utsjekk', { state: handlekurv })
  }

  const handleBestillUkjent = async (hjelpemiddel: Hjelpemiddel, del: UkjentDel) => {
    const epostTekniker = await sisteBestillerepostRef.current

    const handlekurv: Handlekurv = {
      id: uuidv4(),
      serienr,
      brukernr,
      hjelpemiddel,
      deler: [],
      ukjenteDeler: [{ delUkjent: del, antall: 1 }],
      levering: undefined,
      harOpplæringPåBatteri: undefined,
      epostTekniker,
      piloter,
    }

    navigate('/utsjekk', { state: handlekurv })
  }

  const slåOppDeler = async () => {
    try {
      setSlårOppDeler(true)
      logOppslagGjort(hmsnr)
      // Default serienr og brukernr til undefined hvis de er tomme strenger, for å matche backendvalidering
      const oppslag = await rest.hjelpemiddelOppslag(hmsnr, serienr || undefined, brukernr || undefined)

      if (oppslag.feil) {
        setFeilmelding({
          feilmelding: t(`oppslagfeil.${oppslag.feil}`),
          status: oppslag.feil === OppslagFeil.INGET_UTLÅN ? 'error' : 'warning',
        })
        logOppslagFeil(oppslag.feil, hmsnr)
      } else {
        setHjelpemiddel(oppslag.hjelpemiddel)
      }
    } catch (err: any) {
      console.log(`Kunne ikke hente hjelpemiddel`, err)
      logOppslagFeil('FEIL_FRA_BACKEND', hmsnr, err.statusCode)
      let feilmelding = ''
      if (err.isTooManyRequests()) {
        feilmelding = t('error.forMangeOppslag')
      } else {
        feilmelding = t('error.noeGikkGalt')
      }
      setFeilmelding({
        feilmelding,
        tekniskFeilmelding: err,
      })
    } finally {
      setSlårOppDeler(false)
    }
  }

  useEffect(() => {
    slåOppDeler()
  }, [])

  useEffect(() => {
    // Early fetch slik at feltet er klar dersom bestiller går til Utsjekk med ukjent del.
    sisteBestillerepostRef.current = rest
      .hentSisteBestillerepost()
      .then((response) => response.epost)
      .catch(() => null)
  }, [])

  if (slårOppDeler) {
    return (
      <main id="maincontent" tabIndex={-1}>
        <Content>
          <HStack justify="center" style={{ height: '100%' }}>
            <Loader size="2xlarge" title={t('bestillinger.henterDeler')} />
          </HStack>
        </Content>
      </main>
    )
  }

  if (feilmelding) {
    return (
      <main id="maincontent" tabIndex={-1}>
        <Content>
          <Avstand marginTop={32} marginBottom={48}>
            <InfoCard data-color="warning">
              <InfoCard.Header>
                <InfoCard.Title>Feil</InfoCard.Title>
              </InfoCard.Header>
              <InfoCard.Content>
                <VStack gap="space-20">
                  {feilmelding.feilmelding}

                  <Stack>
                    <Button variant="secondary" onClick={() => navigate('/')}>
                      {t('feilside.prøvPåNytt')}
                    </Button>
                  </Stack>
                </VStack>
              </InfoCard.Content>
            </InfoCard>
          </Avstand>
        </Content>
      </main>
    )
  }

  return (
    <main id="maincontent" tabIndex={-1}>
      <Content>
        {hjelpemiddel && (
          <>
            <CustomBox>
              <HStack align="end" justify="space-between">
                <div>
                  <Heading size="xsmall" level="2" spacing data-testid="hjelpemiddel-navn">
                    {t('bestillinger.bestillingTil', { navn: hjelpemiddel.navn })}
                  </Heading>
                  <HStack gap="space-24">
                    <BodyShort>Art.nr. {hmsnr}</BodyShort>
                    {serienr && <BodyShort>Serienr. {serienr}</BodyShort>}
                    {brukernr && <BodyShort>Brukernr. {brukernr}</BodyShort>}
                  </HStack>
                </div>
                <Button
                  icon={<PencilIcon aria-hidden="true" />}
                  variant="tertiary"
                  onClick={() => {
                    navigate('/')
                  }}
                >
                  {t('felles.Endre')}
                </Button>
              </HStack>
            </CustomBox>
            <Avstand marginBottom={48} />
            <LeggTilDel
              hjelpemiddel={hjelpemiddel}
              onLeggTil={(del) => handleBestill(hjelpemiddel, del)}
              onLeggTilUkjent={(del) => handleBestillUkjent(hjelpemiddel, del)}
              handlekurv={undefined}
            />
          </>
        )}
      </Content>
      {!isProd() && (
        <DebugPanel
          piloter={piloter}
          setPiloter={setPiloter}
          antallDagerSidenSistBatteribestilling={hjelpemiddel?.antallDagerSidenSistBatteribestilling}
          setAntallDagerSidenSistBatteribestilling={
            hjelpemiddel
              ? (antallDager) =>
                  setHjelpemiddel({ ...hjelpemiddel, antallDagerSidenSistBatteribestilling: antallDager })
              : undefined
          }
        />
      )}
    </main>
  )
}

export default Delvelger
