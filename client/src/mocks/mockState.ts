import { useSyncExternalStore } from 'react'

import { DelbestillingFeil, OppslagFeil } from '../types/HttpTypes'

// Delt mock-tilstand som styrer MSW-handlerne. Endres fra DebugPanel og settes opp fra Playwright-tester.
// Lagres i localStorage slik at den overlever navigering og reload.
export const MOCK_STATE_STORAGE_KEY = 'delbestilling-mock-state'
const ENDRET_EVENT = 'delbestilling-mock-state-endret'

export type HjelpemiddelOppslagScenario =
  'NORMAL' | OppslagFeil.INGET_UTLÅN | OppslagFeil.TILBYR_IKKE_HJELPEMIDDEL | 'FOR_MANGE_OPPSLAG'

export type DelOppslagScenario = 'NORMAL' | 'SERVERFEIL' | 'FOR_MANGE_OPPSLAG' | 'ER_HJELPEMIDDEL'

export type InnsendingScenario = 'NORMAL' | DelbestillingFeil

export interface MockState {
  hjelpemiddelOppslag: HjelpemiddelOppslagScenario
  delOppslag: DelOppslagScenario
  innsending: InnsendingScenario
  harXKLager: boolean
  // undefined = ikke overstyr verdien fra oppslaget, null = aldri byttet
  antallDagerSidenSistBatteribestilling?: number | null
}

export const defaultMockState: MockState = {
  hjelpemiddelOppslag: 'NORMAL',
  delOppslag: 'NORMAL',
  innsending: 'NORMAL',
  harXKLager: true,
}

let cachedRaw: string | null | undefined
let cachedState: MockState = defaultMockState

export const getMockState = (): MockState => {
  const raw = localStorage.getItem(MOCK_STATE_STORAGE_KEY)
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      cachedState = { ...defaultMockState, ...(raw ? JSON.parse(raw) : {}) }
    } catch {
      cachedState = defaultMockState
    }
  }
  return cachedState
}

export const setMockState = (endringer: Partial<MockState>) => {
  localStorage.setItem(MOCK_STATE_STORAGE_KEY, JSON.stringify({ ...getMockState(), ...endringer }))
  window.dispatchEvent(new Event(ENDRET_EVENT))
}

export const resetMockState = () => {
  localStorage.removeItem(MOCK_STATE_STORAGE_KEY)
  window.dispatchEvent(new Event(ENDRET_EVENT))
}

const subscribe = (callback: () => void) => {
  window.addEventListener(ENDRET_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(ENDRET_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

export const useMockState = () => useSyncExternalStore(subscribe, getMockState)

// Verdien fra siste hjelpemiddeloppslag, før eventuell overstyring. undefined = ingen oppslag gjort ennå.
let sisteOppslagBatteri: number | null | undefined

export const setSisteOppslagBatteri = (antallDager: number | null | undefined) => {
  sisteOppslagBatteri = antallDager
  window.dispatchEvent(new Event(ENDRET_EVENT))
}

export const useSisteOppslagBatteri = () => useSyncExternalStore(subscribe, () => sisteOppslagBatteri)
