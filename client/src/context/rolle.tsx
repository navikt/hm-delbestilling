import React, { Dispatch, SetStateAction, useEffect, useState } from 'react'
import { useErrorBoundary } from 'react-error-boundary'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'

import { GuidePanel, HStack, Loader } from '@navikt/ds-react'

import { Avstand } from '../components/Avstand'
import Content from '../components/Layout/Content'
import useAuth from '../hooks/useAuth'
import { Delbestillerrolle } from '../types/Types'

type RolleContextType = {
  delbestillerrolle: Delbestillerrolle
  setDelbestillerrolle: Dispatch<SetStateAction<Delbestillerrolle | undefined>>
}

const RolleContext = React.createContext<RolleContextType>({
  // fortell TS med ! at disse har en verdi på runtime
  delbestillerrolle: undefined!,
  setDelbestillerrolle: undefined!,
})

export const RolleProvider = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation()
  const [henterRolle, setHenterRolle] = useState(true)
  const [delbestillerrolle, setDelbestillerrolle] = useState<Delbestillerrolle | undefined>()
  const { showBoundary } = useErrorBoundary()

  const { rolle } = useAuth()

  useEffect(() => {
    ;(async () => {
      try {
        const response = await rolle()
        setDelbestillerrolle(response.delbestillerrolle)
      } catch (err: any) {
        console.log(err)
        showBoundary(`Kunne ikke hente rolle: ${err.message}`)
      } finally {
        setHenterRolle(false)
      }
    })()
  }, [])

  if (henterRolle) {
    return (
      <main id="maincontent" tabIndex={-1}>
        <Avstand paddingTop={64} paddingBottom={64}>
          <HStack justify="center">
            <Loader size="large" />
          </HStack>
        </Avstand>
      </main>
    )
  }

  let feilmeldingsTekst = ''

  if (!delbestillerrolle) {
    return (
      <main id="maincontent" tabIndex={-1}>
        <div>{t('error.ingenRolle')}</div>
      </main>
    )
  } else if (delbestillerrolle.kanBestilleDeler === false) {
    feilmeldingsTekst =
      'Du kan ikke bestiller deler, da du ikke er kommunalt ansatt eller jobber i en godkjent organisasjon.'
  }

  if (feilmeldingsTekst) {
    return (
      <main id="maincontent" tabIndex={-1}>
        <Content>
          <Avstand marginTop={40} marginBottom={40}>
            <GuidePanel>{feilmeldingsTekst}</GuidePanel>
          </Avstand>
        </Content>
      </main>
    )
  }

  return <RolleContext.Provider value={{ delbestillerrolle, setDelbestillerrolle }}>{children}</RolleContext.Provider>
}

// Lar oss gruppere flere routes inni en og samme provider
export const RolleContextLayout = () => {
  return (
    <RolleProvider>
      <Outlet />
    </RolleProvider>
  )
}
