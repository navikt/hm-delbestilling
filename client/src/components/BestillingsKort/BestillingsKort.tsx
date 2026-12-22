import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useReactToPrint } from 'react-to-print'

import { PrinterSmallIcon } from '@navikt/aksel-icons'
import { BodyShort, Box, Button, Detail, Heading, HStack, InlineMessage, List, VStack } from '@navikt/ds-react'

import { formaterNorskDato } from '../../helpers/utils'
import { DelbestillingSak, Levering, Ordrestatus } from '../../types/Types'
import { logPrintAvBestillingÅpnet } from '../../utils/analytics/analytics'
import { Avstand } from '../Avstand'
import DellinjestatusTag from '../DellinjestatusTag'
import OrdrestatusTag from '../OrdrestatusTag'

import styles from './BestillingsKort.module.css'

interface Props {
  sak: DelbestillingSak
}

const BestillingsKort = ({ sak }: Props) => {
  const { t } = useTranslation()

  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    onBeforePrint: () => {
      logPrintAvBestillingÅpnet(window.location.pathname)
    },
    documentTitle: `kvittering_delbestilling_${sak.saksnummer}`,
  })

  const visOrdrestatusTag =
    sak.status !== Ordrestatus.DELVIS_SKIPNINGSBEKREFTET && sak.status !== Ordrestatus.SKIPNINGSBEKREFTET

  return (
    <Avstand marginBottom={16}>
      <Box
        padding="space-16"
        background="default"
        borderWidth="1"
        style={{ position: 'relative' }}
        ref={printRef}
        borderRadius="12"
      >
        <Heading size="small" level="3">
          {sak.delbestilling.navn ? <>Bestilling til {sak.delbestilling.navn}</> : <>Bestilling</>}
        </Heading>
        <HStack gap="space-24">
          <Detail>Art.nr. {sak.delbestilling.hmsnr}</Detail>
          {sak.delbestilling.serienr && <Detail>Serienr. {sak.delbestilling.serienr}</Detail>}
          {sak.delbestilling.brukernr && <Detail>Brukernr. {sak.delbestilling.brukernr}</Detail>}
        </HStack>
        <Avstand marginBottom={16} />
        {(sak.delbestilling.deler.length > 0 || sak.delbestilling.ukjenteDeler.length > 0) && (
          <List className={styles.delliste}>
            {sak.delbestilling.deler.map((dellinje, index) => (
              <List.Item key={index} className={styles.dellinje}>
                <VStack gap="space-4">
                  <HStack justify="space-between">
                    <BodyShort size="medium" style={{ marginBottom: '0' }}>
                      {dellinje.del.navn}
                    </BodyShort>
                    <BodyShort size="medium">{dellinje.antall} stk</BodyShort>
                  </HStack>
                  <BodyShort size="medium" textColor="subtle">
                    HMS-nr. {dellinje.del.hmsnr}
                  </BodyShort>
                  <div className={styles.skjulForPrint}>
                    {dellinje.lagerstatusPåBestillingstidspunkt &&
                      dellinje.antall > dellinje.lagerstatusPåBestillingstidspunkt.antallDelerPåLager && (
                        <InlineMessage status="info">{t('bestillinger.del.ikkePåLager')}</InlineMessage>
                      )}
                  </div>
                  <div className={styles.skjulForPrint}>
                    {!visOrdrestatusTag && <DellinjestatusTag dellinje={dellinje} />}
                  </div>
                </VStack>
              </List.Item>
            ))}

            {sak.delbestilling.ukjenteDeler.map((dellinjeUkjentDel, index) => (
              <List.Item key={index} className={styles.dellinje}>
                <VStack gap="space-4">
                  <HStack justify="space-between">
                    {dellinjeUkjentDel.delUkjent.hmsnr && (
                      <BodyShort size="medium" style={{ marginBottom: '0' }}>
                        HMS-nr. {dellinjeUkjentDel.delUkjent.hmsnr}{' '}
                      </BodyShort>
                    )}
                    {dellinjeUkjentDel.delUkjent.levArtNr && (
                      <BodyShort size="medium" style={{ marginBottom: '0' }}>
                        Lev.art.nr. {dellinjeUkjentDel.delUkjent.levArtNr}{' '}
                      </BodyShort>
                    )}
                    <BodyShort size="medium">{dellinjeUkjentDel.antall} stk</BodyShort>
                  </HStack>
                  {dellinjeUkjentDel.delUkjent.beskrivelse && (
                    <BodyShort size="medium" textColor="subtle">
                      {dellinjeUkjentDel.delUkjent.beskrivelse}
                    </BodyShort>
                  )}
                </VStack>
              </List.Item>
            ))}
          </List>
        )}
        <Avstand marginBottom={16} />

        <BodyShort size="small" spacing>
          <strong>
            {sak.delbestilling.levering === Levering.TIL_XK_LAGER
              ? t('bestillinger.tilXKLager')
              : t('bestillinger.serviceOppdrag')}
          </strong>
        </BodyShort>

        <BodyShort size="small" spacing>
          {t('bestillinger.kort.innsendt')} {formaterNorskDato(sak.opprettet)}
        </BodyShort>

        <BodyShort size="small" spacing>
          {t('felles.saksnummer')}: {sak.saksnummer}
        </BodyShort>

        {sak.delbestilling.epostTekniker && (
          <BodyShort size="small" spacing>
            {t('bestillinger.bestillersEpost')}: {sak.delbestilling.epostTekniker}
          </BodyShort>
        )}

        <div className={styles.skjulForPrint}>
          {visOrdrestatusTag && <OrdrestatusTag sak={sak} />}
          <div style={{ position: 'absolute', right: 10, bottom: 10 }}>
            <Button variant="tertiary" onClick={handlePrint} icon={<PrinterSmallIcon aria-hidden="true" />}>
              {t('felles.skrivUt')}
            </Button>
          </div>
        </div>
      </Box>
    </Avstand>
  )
}

export default BestillingsKort
