import type { Page } from '@playwright/test'

import { MOCK_STATE_STORAGE_KEY, type MockState } from '../src/mocks/mockState'

// Setter mock-tilstand før appen lastes. Overskriver ikke tilstand som allerede er satt i denne testen.
export async function initMockState(page: Page, state: Partial<MockState>) {
  await page.addInitScript(
    ([key, state]) => {
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, JSON.stringify(state))
      }
    },
    [MOCK_STATE_STORAGE_KEY, state] as const
  )
}

// Endrer mock-tilstand på en side som allerede er lastet. Gjelder fra neste kall mot mock-API-et.
export async function updateMockState(page: Page, state: Partial<MockState>) {
  await page.evaluate(
    ([key, state]) => {
      const forrige = JSON.parse(localStorage.getItem(key) ?? '{}')
      localStorage.setItem(key, JSON.stringify({ ...forrige, ...state }))
    },
    [MOCK_STATE_STORAGE_KEY, state] as const
  )
}
