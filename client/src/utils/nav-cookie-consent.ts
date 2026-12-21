interface CookieConsent {
  userActionTaken: boolean
  consent: {
    analytics: boolean
    surveys: boolean
  }
}

const noConsent: CookieConsent = {
  userActionTaken: false,
  consent: {
    analytics: false,
    surveys: false,
  },
}

const isCookieConsent = (value: unknown): value is CookieConsent => {
  if (typeof value !== 'object' || value === null || !('consent' in value)) return false
  const { consent } = value
  return (
    'userActionTaken' in value &&
    typeof value.userActionTaken === 'boolean' &&
    typeof consent === 'object' &&
    consent !== null &&
    'analytics' in consent &&
    typeof consent.analytics === 'boolean' &&
    'surveys' in consent &&
    typeof consent.surveys === 'boolean'
  )
}

const parseConsentCookie = (cookie: string): CookieConsent => {
  const prefix = 'navno-consent='
  const consentCookie = cookie
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix))
  const encodedConsent = consentCookie?.slice(prefix.length)
  if (encodedConsent === undefined) return noConsent

  try {
    const value: unknown = JSON.parse(decodeURIComponent(encodedConsent))
    if (isCookieConsent(value)) return value
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof URIError)) throw error
  }

  console.warn('Kunne ikke lese samtykke fra navno-consent.')
  return noConsent
}

export const getCurrentConsent = () => {
  return parseConsentCookie(document.cookie)
}

export const isConsentingToAnalytics = () => {
  const consent = getCurrentConsent()
  return consent.consent.analytics
}

export const isConsentingToSurveys = () => {
  const consent = getCurrentConsent()
  return consent.consent.surveys
}
