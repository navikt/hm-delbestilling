import { Del, Delbestillerrolle, Delbestilling, DelbestillingSak, Hjelpemiddel, HjelpemiddelUtenDeler, Pilot } from './Types'

export interface OppslagRequest {
  brukernr: string | undefined
  serienr: string | undefined
}

export interface OppslagRequestUtenSerienr {
  hmsnr: string
}

export interface OppslagResponseUtenDeler {
  hjelpemiddel: HjelpemiddelUtenDeler | undefined
  feil: OppslagFeil | undefined
}

export interface OppslagResponse {
  hjelpemiddel: Hjelpemiddel | undefined
  feil: OppslagFeil | undefined
  piloter: Pilot[]
}

export interface HjelpemiddelOppslagResponse {
  hjelpemiddel: HjelpemiddelUtenDeler | undefined
  feil: OppslagFeil | undefined
}

export interface DelOppslagResponse {
  del: Del | null
  maksAntall: number
}

export interface DelOppslagFeilResponse {
  feil: DelOppslagFeil
  hjelpemiddelnavn: string
}

export enum DelOppslagFeil {
  'ER_HJELPEMIDDEL' = 'ER_HJELPEMIDDEL',
}

export interface AlleHjelpemidlerMedDelerResponse {
  hjelpemidlerMedDeler: Hjelpemiddel[]
}

export interface TilgjengeligeHjelpemidlerResponse {
  [hmTittel: string]: string[]
}

export interface DellisteResponse {
  sistOppdatert: string
  deler: DellisteDel[]
}

export interface XKLagerResponse {
  xkLager: boolean
}

export interface SisteBatteribestillingResponse {
  antallDagerSiden: number
}

export interface BestillerepostResponse {
  epost: string | null
}

export interface DellisteDel {
  hmsnr: string
  navn: string
  hjmNavn: string
  lagtTil: string
}

export enum OppslagFeil {
  'TILBYR_IKKE_HJELPEMIDDEL' = 'TILBYR_IKKE_HJELPEMIDDEL',
  'INGET_UTLÅN' = 'INGET_UTLÅN',
  'MANGLER_BRUKERNR_ELLER_SERIENR' = 'MANGLER_BRUKERNR_ELLER_SERIENR',
}

export interface DelbestillingRequest {
  delbestilling: Delbestilling
}

export interface DelbestillingResponse {
  id: string
  feil: DelbestillingFeil | null
  saksnummer: number | null
  delbestillingSak: DelbestillingSak | null
}

export enum DelbestillingFeil {
  'INGET_UTLÅN' = 'INGET_UTLÅN',
  'ULIK_GEOGRAFISK_TILKNYTNING' = 'ULIK_GEOGRAFISK_TILKNYTNING',
  'BRUKER_IKKE_FUNNET' = 'BRUKER_IKKE_FUNNET',
  'KAN_IKKE_BESTILLE' = 'KAN_IKKE_BESTILLE',
  'BESTILLE_TIL_SEG_SELV' = 'BESTILLE_TIL_SEG_SELV',
  'FOR_MANGE_BESTILLINGER_SISTE_24_TIMER' = 'FOR_MANGE_BESTILLINGER_SISTE_24_TIMER',
  'MANGLER_BATTERIKURS' = 'MANGLER_BATTERIKURS',
  'ULIK_ADRESSE_PDL_OEBS' = 'ULIK_ADRESSE_PDL_OEBS',
  'UGYLDIG_DEL' = 'UGYLDIG_DEL',
  'LAGERENHET_IKKE_FUNNET' = 'LAGERENHET_IKKE_FUNNET',
}

export interface DelbestillerrolleResponse {
  delbestillerrolle: Delbestillerrolle
}
