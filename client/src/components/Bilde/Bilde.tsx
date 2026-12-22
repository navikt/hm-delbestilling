import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ChevronLeftIcon, ChevronRightIcon, ImageIcon, MagnifyingGlassFillIcon } from '@navikt/aksel-icons'
import { Box, Button, HGrid, HStack, Modal } from '@navikt/ds-react'

import { logÅpningAvBildekarusell } from '../../utils/analytics/analytics'

import styles from './Bilde.module.css'

export const Bilde = ({ imgs, navn }: { imgs: string[]; navn: string }) => {
  if (imgs.length === 0) {
    return (
      <div className={styles.imgWrap}>
        <ImageIcon aria-hidden="true" className={styles.placeholderIcon} />
      </div>
    )
  }

  return <Karusell imgs={imgs} navn={navn} />
}

const Karusell = ({ imgs, navn }: { imgs: string[]; navn: string }) => {
  const [valgtIndex, setValgtIndex] = useState<number>(-1)
  const { t } = useTranslation()

  return (
    <>
      <button
        aria-label={t('bilde.visGalleri', { navn })}
        className={styles.thumbnailButton}
        onClick={() => {
          setValgtIndex(0)
          logÅpningAvBildekarusell()
        }}
      >
        <div className={styles.imgWrap} aria-hidden style={{ position: 'relative' }}>
          <img src={imgs[0]} alt={navn} />
          <div className={styles.magnifyer}>
            <MagnifyingGlassFillIcon style={{ color: 'white' }} />
          </div>
        </div>
      </button>
      {valgtIndex > -1 && (
        <Modal aria-label="Galleri" open onClose={() => setValgtIndex(-1)} closeOnBackdropClick>
          <Modal.Header closeButton>{navn}</Modal.Header>

          <Modal.Body>
            <HStack justify="center">
              <img src={imgs[valgtIndex].replace('400d', '1600d')} alt={navn} style={{ width: '100%' }} />
            </HStack>
          </Modal.Body>

          <Box padding="space-4">
            <HStack justify="space-evenly">
              <Button
                disabled={valgtIndex === 0}
                onClick={() => setValgtIndex((prev) => prev - 1)}
                icon={<ChevronLeftIcon aria-hidden="true" />}
                variant="tertiary"
                aria-label={t('bilde.forrigeBilde')}
              />
              <div style={{ width: '70%' }}>
                <HGrid columns={{ xs: 4, sm: 4, md: 4 }} gap="space-4" align="center">
                  {imgs.map((url, i) => (
                    <button
                      key={i}
                      aria-label={t('bilde.visBilde', { nummer: i + 1, antall: imgs.length, navn })}
                      aria-pressed={valgtIndex === i}
                      className={styles.thumbnailButton}
                      onClick={() => setValgtIndex(i)}
                    >
                      <Box
                        borderWidth={valgtIndex === i ? '4' : '2'}
                        style={{
                          display: 'flex',
                          borderColor: `var(${valgtIndex === i ? '--ax-border-neutral-strong' : '--ax-border-neutral-subtle'})`,
                        }}
                      >
                        <img src={url} alt={navn} style={{ width: '100%' }} />
                      </Box>
                    </button>
                  ))}
                </HGrid>
              </div>

              <Button
                disabled={valgtIndex + 1 === imgs.length}
                onClick={() => setValgtIndex((prev) => prev + 1)}
                icon={<ChevronRightIcon aria-hidden="true" />}
                variant="tertiary"
                aria-label={t('bilde.nesteBilde')}
              />
            </HStack>
          </Box>
        </Modal>
      )}
    </>
  )
}
