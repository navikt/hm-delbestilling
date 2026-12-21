import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

import { XMarkIcon } from '@navikt/aksel-icons'
import { BodyLong, Button, InfoCard, Link } from '@navikt/ds-react'

import { Avstand } from './Avstand'

const STORAGE_KEY = 'hm-delbestilling-batterikurs-2026-v2'

const BatterikursInfo = () => {
  const { t } = useTranslation()
  const [erLukket, setErLukket] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true'
    } catch (error) {
      console.warn('Kunne ikke lese om informasjonen om batterikurset er lukket.', error)
      return false
    }
  })

  const lukkInfo = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'true')
    } catch (error) {
      console.warn('Kunne ikke huske at informasjonen om batterikurset er lukket.', error)
    }
    setErLukket(true)
  }

  if (erLukket) return null

  return (
    <Avstand marginTop={16}>
      <InfoCard as="section" data-color="info" aria-labelledby="batterikurs-info-tittel">
        <InfoCard.Header>
          <InfoCard.Title id="batterikurs-info-tittel">{t('nyhet.tittel')}</InfoCard.Title>
          <Button
            type="button"
            variant="tertiary"
            data-color="neutral"
            size="small"
            icon={<XMarkIcon aria-hidden />}
            aria-label={t('nyhet.lukk')}
            title={t('nyhet.lukk')}
            onClick={lukkInfo}
            style={{ marginLeft: 'auto', flexShrink: 0, alignSelf: 'center' }}
          />
        </InfoCard.Header>
        <InfoCard.Content>
          <BodyLong spacing>{t('nyhet.frist')}</BodyLong>
          <BodyLong>
            <Trans
              i18nKey="nyhet.kurs"
              components={{
                kursLenke: (
                  <Link
                    href="https://www.kunnskapsbanken.net/nytt-kurs-om-handtering-av-batterier/"
                    target="_blank"
                    rel="noopener noreferrer"
                    inlineText
                  >
                    {null}
                  </Link>
                ),
              }}
            />
          </BodyLong>
        </InfoCard.Content>
      </InfoCard>
    </Avstand>
  )
}

export default BatterikursInfo
