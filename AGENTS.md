# Note operative

- Test: `npm test` (crea `build/player/` con esbuild, poi `node --test`). Il test end-to-end usa jsdom e il comando `unzip`.
- Corsi di esempio: `examples/sicurezza-base.scormstudio` (base) e `examples/catalogo-completo.scormstudio` (tutti gli 11 blocchi, verifica finale); `npm run export:example` scrive i pacchetti di entrambi in `out/`.
- Formato CSV per l'import delle domande: `docs/domande-esempio.csv` (parser in `src/core/questions-csv.js`).
- Il codice è in moduli ES. `src/core/format.js`, `src/blocks/**/definition.js`, `src/shared/` e `src/player/` non devono usare Node: girano anche nel browser.
- Il player viene unito in un solo script ES2017 (`scripts/build-player.js`): niente `import()` dinamici né API più recenti senza verificare il bundle.
- Ogni file del player copiato nel pacchetto deve conservare la nota della Output Exception (lo controlla `test/export.test.js`).
- Cambiare lo schema dei file di progetto significa: incrementare `SCHEMA_VERSION`, aggiungere una migrazione in `src/core/migrations.js` e un test con un file della versione precedente.
- Nuovi tipi di blocco: vedi `docs/blocchi.md`. Gli id dei blocchi devono restare stabili: lo stato salvato e le interactions li usano.
- Editor: `npm start` (build + Electron). Su questa macchina `ELECTRON_RUN_AS_NODE=1` è già impostato; avviare con `env -u ELECTRON_RUN_AS_NODE electron .`, altrimenti Electron parte in modalità Node e `app` è undefined.
- Prova dell'interfaccia: `npm run test:ui` (script in `test/ui/editor-flow.js`). Per una schermata: `RQ_OPEN=<cartella.scormstudio> RQ_SCREENSHOT=out.png RQ_COMMANDS=select:<blockId>,tab:settings,lang:en,preview RQ_USER_DATA=<tmp>` (`RQ_WINDOW_SIZE=1100x720` per la misura della finestra; comandi anche `tab:design`, `tab:translations`, `lmstest`, `scroll:<px>`); l'app salva la schermata ed esce.
- L'editor modifica il progetto solo con funzioni pure in `src/editor/model/commands.js` passate a `store.apply`: è ciò che rende possibile annulla/ripristina.
- App per macOS: `npm run dist:mac` (electron-builder, config in `package.json` → `build`). Il runtime dell'app non usa pacchetti npm: tutto ciò che serve al renderer è nel bundle, quindi le librerie stanno in `devDependencies`. Prova dell'app impacchettata: `RQ_APP="dist/mac-universal/Open SCORM Studio.app/Contents/MacOS/Open SCORM Studio" npm run test:ui`. Rilascio: `docs/rilascio.md`. L'app non si firma con un certificato Apple (decisione dell'autore): solo firma ad-hoc.
- Decisioni non ovvie: `docs/decisioni.md`. Aggiornare `docs/roadmap.md` quando una voce è fatta.
