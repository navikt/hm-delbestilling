import { useState } from 'react'
import { useLocation } from 'react-router-dom'

import { Box, Button, Checkbox, Detail, Heading, HStack, Select, TextField, VStack } from '@navikt/ds-react'

import {
  DelOppslagScenario,
  HjelpemiddelOppslagScenario,
  InnsendingScenario,
  resetMockState,
  setMockState,
  useMockState,
  useSisteOppslagBatteri,
} from '../../mocks/mockState'
import { DelbestillingFeil, OppslagFeil } from '../../types/HttpTypes'

import styles from './DebugPanel.module.css'

type Seksjon = 'hjelpemiddelOppslag' | 'batteri' | 'delOppslag' | 'xkLager' | 'innsending'

const relevanteSeksjoner: Record<string, Seksjon[]> = {
  '/': ['hjelpemiddelOppslag'],
  '/deler': ['hjelpemiddelOppslag', 'batteri', 'delOppslag'],
  '/utsjekk': ['delOppslag', 'xkLager', 'innsending'],
}

const alleSeksjoner: Seksjon[] = ['hjelpemiddelOppslag', 'batteri', 'delOppslag', 'xkLager', 'innsending']

const hjelpemiddelOppslagValg: Record<HjelpemiddelOppslagScenario, string> = {
  NORMAL: 'Normal',
  [OppslagFeil.INGET_UTLÅN]: 'Ingen utlån (404, krever serienr/brukernr)',
  [OppslagFeil.TILBYR_IKKE_HJELPEMIDDEL]: 'Tilbyr ikke hjelpemiddel (404)',
  FOR_MANGE_OPPSLAG: 'For mange oppslag (429)',
}

const delOppslagValg: Record<DelOppslagScenario, string> = {
  NORMAL: 'Normal',
  ER_HJELPEMIDDEL: 'Er et hjelpemiddel (422)',
  SERVERFEIL: 'Serverfeil (500)',
  FOR_MANGE_OPPSLAG: 'For mange oppslag (429)',
}

const innsendingValg: InnsendingScenario[] = ['NORMAL', ...Object.values(DelbestillingFeil)]

const DebugPanel = () => {
  const [erSkjult, setErSkjult] = useState(false)
  const [visAlle, setVisAlle] = useState(false)
  const { pathname } = useLocation()
  const mockState = useMockState()
  const sisteOppslagBatteri = useSisteOppslagBatteri()

  // Skjul under Playwright-tester, ellers kan panelet dekke knapper testene skal klikke på
  if (navigator.webdriver) {
    return null
  }

  if (erSkjult) {
    return (
      <Box className={styles.wrapper} background="raised">
        <Button size="small" variant="secondary" onClick={() => setErSkjult(false)} tabIndex={-1}>
          Vis debugpanel
        </Button>
      </Box>
    )
  }

  const brukerMsw = window.appSettings.USE_MSW === true
  const seksjoner = visAlle ? alleSeksjoner : (relevanteSeksjoner[pathname] ?? [])
  const vis = (seksjon: Seksjon) => seksjoner.includes(seksjon)
  const overstyrerBatteri = mockState.antallDagerSidenSistBatteribestilling !== undefined

  return (
    <Box className={styles.wrapper} background="raised">
      <Button
        style={{ position: 'absolute', top: '7px', right: '7px' }}
        size="small"
        variant="secondary"
        onClick={() => setErSkjult(true)}
        tabIndex={-1}
      >
        -
      </Button>
      <Heading size="xsmall">[DEBUG]</Heading>
      {brukerMsw && (
        <VStack gap="space-8" marginBlock="space-8">
          <Detail>
            Endringer gjelder fra neste kall mot mock-API-et. Trykk «Last inn på nytt» for å ta dem i bruk på denne
            siden.
          </Detail>
          {vis('hjelpemiddelOppslag') && (
            <Select
              size="small"
              label="Hjelpemiddeloppslag"
              value={mockState.hjelpemiddelOppslag}
              onChange={(e) => setMockState({ hjelpemiddelOppslag: e.target.value as HjelpemiddelOppslagScenario })}
            >
              {Object.entries(hjelpemiddelOppslagValg).map(([verdi, tekst]) => (
                <option key={verdi} value={verdi}>
                  {tekst}
                </option>
              ))}
            </Select>
          )}
          {vis('batteri') && (
            <TextField
              size="small"
              type="number"
              label="Dager siden sist batteribytte"
              description="Tom = aldri byttet"
              value={(overstyrerBatteri ? mockState.antallDagerSidenSistBatteribestilling : sisteOppslagBatteri) ?? ''}
              onChange={(e) => {
                const verdi = e.target.value
                setMockState({ antallDagerSidenSistBatteribestilling: verdi === '' ? null : Number(verdi) })
              }}
            />
          )}
          {vis('delOppslag') && (
            <Select
              size="small"
              label="Deloppslag (manuell del)"
              value={mockState.delOppslag}
              onChange={(e) => setMockState({ delOppslag: e.target.value as DelOppslagScenario })}
            >
              {Object.entries(delOppslagValg).map(([verdi, tekst]) => (
                <option key={verdi} value={verdi}>
                  {tekst}
                </option>
              ))}
            </Select>
          )}
          {vis('xkLager') && (
            <Checkbox
              size="small"
              checked={mockState.harXKLager}
              onChange={(e) => setMockState({ harXKLager: e.target.checked })}
            >
              Har XK-lager
            </Checkbox>
          )}
          {vis('innsending') && (
            <Select
              size="small"
              label="Innsending"
              value={mockState.innsending}
              onChange={(e) => setMockState({ innsending: e.target.value as InnsendingScenario })}
            >
              {innsendingValg.map((verdi) => (
                <option key={verdi} value={verdi}>
                  {verdi === 'NORMAL' ? 'Normal' : verdi}
                </option>
              ))}
            </Select>
          )}
          <Checkbox size="small" checked={visAlle} onChange={(e) => setVisAlle(e.target.checked)}>
            Vis alle innstillinger
          </Checkbox>
          <HStack gap="space-8">
            <Button size="small" variant="secondary" onClick={resetMockState}>
              Nullstill
            </Button>
            <Button size="small" variant="secondary" onClick={() => window.location.reload()}>
              Last inn på nytt
            </Button>
          </HStack>
        </VStack>
      )}
      <Detail>Git-commit: {window.appSettings.GIT_COMMIT}</Detail>
    </Box>
  )
}

export default DebugPanel
