# hm-delbestilling

Frontend-applikasjon for bestilling av deler fra teknikere

Koden er delt i to separate moduler:

- `server` – Go-backend
- `client` – React-frontend

## Kom i gang

### Forutsetninger

- Node ≥ 20
- Go (for serveren)

### Installasjon

1. Installer avhengigheter fra prosjektroten:
```bash
pnpm install
```

2. Start applikasjonen lokalt med mockede data:
```bash
pnpm run dev
```

Applikasjonen bruker [Mock Service Worker](https://mswjs.io/) for å mocke API-endepunkter, så du trenger ikke å starte backend.

3. Gå til `localhost:3000`

## Test med Playwright lokalt
Kjør `pnpm run playwright` eller `pnpm run playwright:ui`.

## Bygge for produksjon

```bash
pnpm build
```

Dette bygger client (TypeScript + Vite) og server (Go) sekvensielt.

Du kan også bygge dem uavhengig:
```bash
pnpm run build:client  # TypeScript + Vite build
pnpm run build:server  # Go build
```

## Testguide

Lokalt og i dev-ekstern svarer MSW-mocken på API-kallene:

- Lokalt og i Playwright-testene svarer HMS-nr. 301996 (Minicrosser X2 4W 15 km/t) med et utdrag av ekte data fra dev, lagret i `client/src/mocks/data/`. Bruk dette når du tester uten nett. Delene inkluderer batterier.
- Lokalt gir manuelt deloppslag på HMS-nr. 301996 «er et hjelpemiddel». Når du bestiller til 301996, gir delene (for eksempel batteriet 022005 eller lev.art.nr. 1523-1107) delens maks antall. Andre deler regnes som ukjente og kan bestilles opptil 4.
- Alle andre oppslag, og alle oppslag i dev-ekstern, går mot `hjelpemidler.ekstern.dev.nav.no`.

Feilsituasjoner styres fra DEBUG-panelet nederst på siden, ikke med egne testnumre:

- feil ved hjelpemiddeloppslag
- antall dager siden siste batteribytte
- feil ved deloppslag
- XK-lager
- feil ved innsending, for eksempel «Mangler batterikurs»

Endringer i panelet gjelder fra neste kall mot mocken. Trykk «Last inn på nytt» for å ta dem i bruk på siden du står på.
Playwright-testene setter samme tilstand med `initMockState` og `updateMockState` fra `client/tests/mockState.ts`.

Mocken svarer «Mangler batterikurs» uavhengig av dato. Før 1. januar 2027 må du krysse av for opplæring før du sender inn. Fra 1. januar 2027 vises ikke avkrysningen.
(I prod sjekker API-et batterikurset først fra 1. januar 2027.)

## Arkitektur og dataflyt

[Se diagrammer for systemkontekst, tillitsgrenser og bestillingsflyt](docs/arkitektur.md).

## WCAG

[WCAG-rapport ligger her](https://a11y-statement.nav.no/reports/e235e6ea-91d9-4e41-a5b4-dc1a1968e8fb)
