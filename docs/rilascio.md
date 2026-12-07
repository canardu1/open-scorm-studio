# Come si pubblica una versione

1. Aggiorna `version` in `package.json` (es. `1.0.1`) e `docs/roadmap.md`, poi fai il commit su `main`.
2. Crea e invia il tag: `git tag v1.0.1 && git push origin v1.0.1`.
3. Il workflow **Release** (`.github/workflows/release.yml`) esegue i test, crea l'app universale per macOS
   (.dmg e .zip) con la firma ad-hoc, la prova con `npm run test:ui` impacchettata e
   allega i corsi di esempio. Il risultato è una **release in bozza**.
4. Controlla la bozza, scrivi le novità e pubblicala. Da quel momento le app installate mostrano l'avviso.

Senza tag (**Run workflow** dalla scheda Actions) crea solo l'app, scaricabile tra gli artifact del job.

## Firma

L'app **non è firmata né notarizzata** con un certificato Apple: è una scelta del progetto
(vedi `docs/decisioni.md`). electron-builder applica solo la firma «ad-hoc» (`mac.identity: "-"`),
necessaria perché l'app parta sui Mac Apple Silicon senza l'errore «è danneggiata». Al primo avvio macOS
chiede conferma: la guida spiega come aprirla (`docs/guida.md`, «Installazione»).

Se un giorno servisse la firma: certificato «Developer ID Application», `mac.identity` tolto o impostato
al nome del certificato, `hardenedRuntime: true` con le entitlements di Electron (`allow-jit`) e
`notarize: true` con `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.

## In locale

`npm run dist:mac` crea l'app in `dist/`. Per provarla:
`RQ_APP="dist/mac-universal/Open SCORM Studio.app/Contents/MacOS/Open SCORM Studio" npm run test:ui`.
