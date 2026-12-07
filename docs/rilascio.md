# Come si pubblica una versione

1. Aggiorna `version` in `package.json` (es. `1.0.1`) e `docs/roadmap.md`, poi fai il commit su `main`.
2. Crea e invia il tag: `git tag v1.0.1 && git push origin v1.0.1`.
3. Il workflow **Release** (`.github/workflows/release.yml`) esegue i test, crea l'app universale per macOS
   (.dmg e .zip), la firma e la notarizza se ci sono i secret, la prova con `npm run test:ui` impacchettata e
   allega i corsi di esempio. Il risultato è una **release in bozza**.
4. Controlla la bozza, scrivi le novità e pubblicala. Da quel momento le app installate mostrano l'avviso.

Senza tag (**Run workflow** dalla scheda Actions) crea solo l'app, scaricabile tra gli artifact del job.

## Firma e notarizzazione

Servono un account Apple Developer e un certificato **Developer ID Application**. In
*Settings → Secrets and variables → Actions* del repository aggiungi:

| Secret | Contenuto |
|---|---|
| `CSC_LINK` | il certificato esportato da Accesso Portachiavi in .p12, codificato: `base64 -i cert.p12 | pbcopy` |
| `CSC_KEY_PASSWORD` | la password scelta per il .p12 |
| `APPLE_ID` | l'Apple ID dell'account sviluppatore |
| `APPLE_APP_SPECIFIC_PASSWORD` | una password per app da appleid.apple.com |
| `APPLE_TEAM_ID` | il Team ID (10 caratteri, in developer.apple.com → Membership) |

Senza secret l'app viene creata lo stesso ma non firmata: macOS la blocca al primo avvio
(si apre con clic destro → Apri). Non pubblicare una versione principale in questo stato.

## In locale

`npm run dist:mac` crea l'app in `dist/`. Con un certificato Developer ID nel Portachiavi viene firmata;
per la notarizzazione esporta `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` e aggiungi
`-c.mac.notarize=true`. Per provare l'app creata: `RQ_APP="dist/mac-universal/RQ Studio.app/Contents/MacOS/RQ Studio" npm run test:ui`.
