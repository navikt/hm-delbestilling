import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ArrowsCirclepathIcon } from '@navikt/aksel-icons'
import {
  BodyLong,
  BodyShort,
  Box,
  Button,
  Detail,
  Heading,
  HStack,
  InfoCard,
  InlineMessage,
  List,
  Pagination,
  Search,
  Show,
  TextField,
  VStack,
} from '@navikt/ds-react'

import FlexedStack from '../components/Layout/FlexedStack'
import { erGyldigArtnr, erGyldigLevartnr } from '../helpers/utils'
import rest, { ApiError } from '../services/rest'
import { DelOppslagFeil } from '../types/HttpTypes'
import { Del, Handlekurv, Hjelpemiddel, UkjentDel } from '../types/Types'

import { Beskrivelser } from './Beskrivelser/Beskrivelser'
import { Bilde } from './Bilde/Bilde'
import DelInnhold from './DelInhold/DelInhold'
import { CustomBox } from './Layout/CustomBox'
import { Avstand } from './Avstand'
import DelKategoriVelger, { useDelKategorier } from './DelKategoriVelger'
import InfoOmDel from './InfoOmDel'
import TilbehørSpørsmål, { TilbehorInfo } from './TilbehørSpørsmål'

import infoOmDelStyles from './InfoOmDel.module.css'
import styles from './LeggTilDel.module.css'

interface Props {
  hjelpemiddel: Hjelpemiddel
  onLeggTil: (del: Del) => void
  onLeggTilUkjent: (del: UkjentDel) => void
  handlekurv: Handlekurv | undefined
}
const LeggTilDel = ({ hjelpemiddel, onLeggTil, onLeggTilUkjent, handlekurv }: Props) => {
  const { delKategorier, kategoriFilter, setKategoriFilter } = useDelKategorier(hjelpemiddel.deler)

  const { t } = useTranslation()
  const [søk, setSøk] = useState('')
  const [tilbehorInfo, setTilbehorInfo] = useState<Record<string, TilbehorInfo>>({})
  const [visHmsnrInputForUkjentDel, setVisHmsnrInputForUkjentDel] = useState(true)
  const [page, setPage] = useState(1)
  const [hmsnr, setHmsnr] = useState('')
  const [levArtNr, setLevArtNr] = useState('')
  const [beskrivelse, setBeskrivelse] = useState('')
  const [errorMessageUkjentDel, setErrorMessageUkjentDel] = useState<string | null>(null)
  const [submitAttempt, setSubmitAttempt] = useState(false)
  const [slårOppDel, setSlårOppDel] = useState(false)
  const [oppslagFeil, setOppslagFeil] = useState<string | null>(null)

  const pageSize = 10
  const errorMessageBeskrivelse = !beskrivelse.trim() ? t('leggTilDel.ukjentDel.feilBeskrivelse') : null

  useEffect(() => {
    setPage(1)
  }, [kategoriFilter, søk])

  useEffect(() => {
    let nyErrorMessage = null

    if (visHmsnrInputForUkjentDel) {
      if (handlekurv?.ukjenteDeler.some((del) => del.delUkjent.hmsnr === hmsnr)) {
        nyErrorMessage = t('leggTilDel.ukjentDel.hmsnrAlleredeLagtTil')
      }

      if (hmsnr.length !== 6) {
        nyErrorMessage = t('leggTilDel.ukjentDel.feilHmsnr')
      }
    }

    if (!visHmsnrInputForUkjentDel) {
      if (handlekurv?.ukjenteDeler.some((del) => del.delUkjent.levArtNr === levArtNr)) {
        nyErrorMessage = t('leggTilDel.ukjentDel.levartnrAlleredeLagtTil')
      }

      if (levArtNr.trim() === hjelpemiddel.hmsnr) {
        nyErrorMessage = t('leggTilDel.ukjentDel.levartnrErHjelpemiddeletsHmsnr')
      }

      if (levArtNr.length < 1) {
        nyErrorMessage = t('leggTilDel.ukjentDel.feilLevartnr')
      }
    }

    setErrorMessageUkjentDel(nyErrorMessage)
  }, [hmsnr, levArtNr, visHmsnrInputForUkjentDel, handlekurv, hjelpemiddel.hmsnr, t])

  const harIngenDeler = !hjelpemiddel.deler || hjelpemiddel.deler.length === 0

  const filtrerteDeler = (hjelpemiddel.deler ?? [])
    .filter((del) => (søk ? del.navn.toLowerCase().includes(søk.toLowerCase()) || del.hmsnr.includes(søk) : true))
    .filter((del) => (kategoriFilter ? del.kategori === kategoriFilter : true))

  const delerForSide = (deler: Del[], page: number) => {
    const startIndex = (page - 1) * pageSize
    const endIndex = startIndex + pageSize
    return deler.slice(startIndex, endIndex)
  }

  const antallSider = Math.ceil(filtrerteDeler.length / pageSize)
  const delerPåSide = delerForSide(filtrerteDeler, page)

  const handleLeggTilUkjent = async () => {
    setSubmitAttempt(true)
    if (slårOppDel || errorMessageUkjentDel || errorMessageBeskrivelse) {
      return
    }

    setOppslagFeil(null)
    let maksAntall: number | undefined = undefined
    const delId = visHmsnrInputForUkjentDel ? { hmsnr } : { levArtNr: levArtNr.trim() }
    setSlårOppDel(true)
    try {
      const oppslag = await rest.delOppslag({ hjelpemiddelHmsnr: hjelpemiddel.hmsnr, ...delId })
      if ('feil' in oppslag) {
        if (oppslag.feil !== DelOppslagFeil.ER_HJELPEMIDDEL) {
          throw new Error(`Uventet svar ved oppslag av del ${JSON.stringify(delId)}: ${oppslag.feil}`)
        }
        setOppslagFeil(t('leggTilDel.ukjentDel.erHjelpemiddel', { hmsnr, navn: oppslag.hjelpemiddelnavn }))
        return
      }
      maksAntall = oppslag.maksAntall
    } catch (err: unknown) {
      // Oppslag på lev.art.nr er kun for å finne maksAntall, så feil skal ikke hindre bestilling
      if (visHmsnrInputForUkjentDel) {
        console.error('Kunne ikke slå opp HMS-nr for del', err)
        setOppslagFeil(
          t(err instanceof ApiError && err.isTooManyRequests() ? 'error.forMangeOppslag' : 'error.noeGikkGalt')
        )
        return
      }
      console.warn('Kunne ikke slå opp lev.art.nr for del, bruker standard maksAntall', err)
    } finally {
      setSlårOppDel(false)
    }

    onLeggTilUkjent({
      hmsnr: hmsnr || undefined,
      levArtNr: levArtNr || undefined,
      beskrivelse: beskrivelse.trim() || undefined,
      maksAntall,
    })
  }

  return (
    <>
      {harIngenDeler ? (
        <InfoCard data-color="accent">
          <InfoCard.Header>
            <InfoCard.Title>{t('leggTilDel.ingenDeler.tittel')}</InfoCard.Title>
          </InfoCard.Header>
          <InfoCard.Content>{t('leggTilDel.ingenDeler.innhold')}</InfoCard.Content>
        </InfoCard>
      ) : (
        <>
          <Heading size="medium" level="3" spacing>
            Deler til {hjelpemiddel.navn}
          </Heading>

          <Avstand marginBottom={8}>
            <DelKategoriVelger
              setKategoriFilter={setKategoriFilter}
              delKategorier={delKategorier}
              kategoriFilter={kategoriFilter}
              onKategoriClick={() => setSøk('')}
            />

            <Avstand marginBottom={16} />

            <VStack gap="space-8">
              <HStack justify="start" align="end" gap="space-4">
                <div>
                  <Search
                    label="Søk"
                    variant="simple"
                    hideLabel
                    value={søk}
                    onChange={(val) => {
                      setSøk(val)
                      if (val) {
                        setKategoriFilter(undefined)
                      }
                    }}
                  />
                </div>
              </HStack>
              <BodyShort role="status" aria-live="polite" aria-atomic="true">
                {filtrerteDeler.length === 0
                  ? t('hjelpemidler.sok.ingenTreff')
                  : t('hjelpemidler.sok.treff', { antall: filtrerteDeler.length })}
              </BodyShort>
            </VStack>
          </Avstand>

          {delerPåSide.length > 0 && (
            <List className={styles.delListe}>
              {delerPåSide.map((del) => {
                const erFastLagervare = del.lagerstatus.minmax
                const erBatteri = del.kategori.toLowerCase() === 'batteri'

                // Batteri er i seg selv dekket av garanti i 1 år
                const harNyligBlittBestiltBatteri =
                  erBatteri &&
                  hjelpemiddel.antallDagerSidenSistBatteribestilling !== null &&
                  hjelpemiddel.antallDagerSidenSistBatteribestilling < 365

                // Dersom hjelpemiddelet er innenfor garantitiden, så kan batteriet være dekket av garantien
                const dekketAvHjelpemiddeletsGaranti = erBatteri && hjelpemiddel.erInnenforGaranti === true

                const erDekketAvGaranti = harNyligBlittBestiltBatteri || dekketAvHjelpemiddeletsGaranti

                const kanBestilles = !erDekketAvGaranti

                const tilbehorSvar = tilbehorInfo[del.hmsnr]
                const kanBestilleTilbehor = del.erTilbehør ? tilbehorSvar?.harTilbehørFraFør === true : true

                return (
                  <List.Item key={del.hmsnr}>
                    <Avstand marginBottom={12}>
                      <CustomBox>
                        <DelInnhold>
                          <VStack gap="space-12">
                            <FlexedStack>
                              <Bilde imgs={del.imgs} navn={del.navn} />
                              <Beskrivelser>
                                <InfoOmDel del={del} erFastLagervare={erFastLagervare} />

                                {harNyligBlittBestiltBatteri &&
                                hjelpemiddel.antallDagerSidenSistBatteribestilling !== null ? (
                                  <Avstand marginTop={20}>
                                    <Detail textColor="subtle" className={infoOmDelStyles.utvidetBredde}>
                                      {t('del.antallDagerSidenSistBatteribestilling', {
                                        count: hjelpemiddel.antallDagerSidenSistBatteribestilling,
                                      })}
                                    </Detail>
                                  </Avstand>
                                ) : dekketAvHjelpemiddeletsGaranti ? (
                                  <Avstand marginTop={20}>
                                    <Detail className={infoOmDelStyles.utvidetBredde}>
                                      {t('del.hjelpemiddelErInnenforGarantitid')}
                                    </Detail>
                                  </Avstand>
                                ) : null}
                              </Beskrivelser>
                            </FlexedStack>
                            {del.erTilbehør && kanBestilles && (
                              <Avstand marginTop={16}>
                                <TilbehørSpørsmål
                                  delId={del.hmsnr}
                                  tilbehorInfo={tilbehorInfo}
                                  setTilbehorInfo={setTilbehorInfo}
                                />
                              </Avstand>
                            )}
                          </VStack>

                          {kanBestilles && kanBestilleTilbehor && (
                            <Button variant="secondary" onClick={() => onLeggTil(del)}>
                              {t('bestillinger.bestill')}
                            </Button>
                          )}
                        </DelInnhold>
                      </CustomBox>
                    </Avstand>
                  </List.Item>
                )
              })}
            </List>
          )}
          {antallSider > 1 && (
            <HStack justify="center">
              <Show below="md" asChild>
                <Pagination
                  className={styles.pagination}
                  page={page}
                  onPageChange={setPage}
                  count={antallSider}
                  size="small"
                  boundaryCount={1}
                  siblingCount={0}
                  prevNextTexts={false}
                />
              </Show>
              <Show above="md" asChild>
                <Pagination
                  page={page}
                  onPageChange={setPage}
                  count={antallSider}
                  boundaryCount={1}
                  siblingCount={1}
                  prevNextTexts
                />
              </Show>
            </HStack>
          )}
        </>
      )}
      <Avstand marginTop={16} />
      <Box padding="space-24" background="neutral-soft" borderWidth="1" borderRadius="12" borderColor="neutral-subtleA">
        <HStack justify="space-between" align="end" gap="space-8">
          <VStack gap="space-12" style={{ flex: '1 1 415px', minWidth: 0 }}>
            <Heading level="3" size="small">
              {t('bestillinger.finnerIkkeDel')}
            </Heading>
            <BodyLong textColor="subtle" size="small">
              {t('bestillinger.leggTilDelManuelt')}
            </BodyLong>
            {visHmsnrInputForUkjentDel ? (
              <>
                <HStack gap="space-8" align="end">
                  <TextField
                    style={{ width: '200px', maxWidth: '100%' }}
                    label={t('oppslag.artnr')}
                    value={hmsnr}
                    onChange={(e) => {
                      if (erGyldigArtnr(e.target.value)) {
                        setHmsnr(e.target.value)
                        setOppslagFeil(null)
                      }
                    }}
                    disabled={slårOppDel}
                    data-testid="input-artnr"
                    error={submitAttempt && (errorMessageUkjentDel || oppslagFeil)}
                  />
                  <Button
                    icon={<ArrowsCirclepathIcon aria-hidden />}
                    variant="tertiary"
                    size="small"
                    disabled={slårOppDel}
                    onClick={() => {
                      setHmsnr('')
                      setBeskrivelse('')
                      setOppslagFeil(null)
                      setVisHmsnrInputForUkjentDel(false)
                    }}
                  >
                    {t('oppslag.byttTilLevartnr')}
                  </Button>
                </HStack>
              </>
            ) : (
              <>
                <HStack gap="space-8" align="end">
                  <TextField
                    style={{ width: '200px', maxWidth: '100%' }}
                    label={t('oppslag.levartnr')}
                    value={levArtNr}
                    onChange={(e) => erGyldigLevartnr(e.target.value) && setLevArtNr(e.target.value)}
                    disabled={slårOppDel}
                    data-testid="input-levartnr"
                    error={submitAttempt && errorMessageUkjentDel}
                  />
                  <Button
                    icon={<ArrowsCirclepathIcon aria-hidden />}
                    variant="tertiary"
                    size="small"
                    disabled={slårOppDel}
                    onClick={() => {
                      setLevArtNr('')
                      setBeskrivelse('')
                      setOppslagFeil(null)
                      setVisHmsnrInputForUkjentDel(true)
                    }}
                  >
                    {t('oppslag.byttTilHmsnr')}
                  </Button>
                </HStack>
              </>
            )}

            <TextField
              className={styles.beskrivelse}
              label={t('leggTilDel.ukjentDel.beskrivelse')}
              value={beskrivelse}
              disabled={slårOppDel}
              onChange={(e) => setBeskrivelse(e.target.value)}
              maxLength={200}
              data-testid="input-ukjent-del-beskrivelse"
              error={submitAttempt && errorMessageBeskrivelse}
            />

            <InlineMessage status="info" size="small">
              {t('bestillinger.måManueltSaksbehandles')}
            </InlineMessage>
          </VStack>

          <Box background="default" borderRadius="12">
            <Button variant="secondary" loading={slårOppDel} onClick={handleLeggTilUkjent}>
              {t('bestillinger.bestill')}
            </Button>
          </Box>
        </HStack>
      </Box>
    </>
  )
}

const lagerTilEnhetnavnMap: { [key: string]: string } = {
  '01': 'Øst-Viken',
  '02': 'Oslo',
  '03': 'Oslo',
  '04': 'Elverum',
  '05': 'Gjøvik',
  '06': 'Vest-Viken',
  '07': 'Vestfold og Telemark',
  '08': 'Vestfold og Telemark',
  '09': 'Agder',
  '10': 'Agder',
  '11': 'Rogaland',
  '12': 'Vestland-Bergen',
  '14': 'Vestland-Førde',
  '15': 'Møre og Romsdal',
  '16': 'Trøndelag',
  '17': 'Trøndelag',
  '18': 'Nordland',
  '19': 'Troms og Finnmark',
  '20': 'Troms og Finnmark',
}

export default LeggTilDel
