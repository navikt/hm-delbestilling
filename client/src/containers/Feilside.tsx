import { ErrorBoundary } from 'react-error-boundary'
import { useTranslation } from 'react-i18next'

import { Button } from '@navikt/ds-react'

import { Avstand } from '../components/Avstand'
import { Feilmelding } from '../components/Feilmelding'
import Content from '../components/Layout/Content'

interface Props {
  error: any
  resetErrorBoundary: ErrorBoundary['resetErrorBoundary']
}

const Feilside = ({ error, resetErrorBoundary }: Props) => {
  const { t } = useTranslation()
  return (
    <main id="maincontent" tabIndex={-1}>
      <Content>
        <Avstand marginTop={16} marginBottom={16}>
          <Feilmelding feilmelding={{ feilmelding: t('feilside.noeGikkGalt'), tekniskFeilmelding: error }} />
          <Avstand marginTop={16} />
          <Button onClick={resetErrorBoundary}>{t('feilside.prøvPåNytt')}</Button>
        </Avstand>
      </Content>
    </main>
  )
}

export default Feilside
