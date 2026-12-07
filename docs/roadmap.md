# Roadmap v1

Cinque fasi in sequenza. Si passa alla successiva solo quando il test del gate funziona.
Le decisioni prese lungo la strada sono in [decisioni.md](decisioni.md).

## Fase 1 — Fondamenta ✅

Fissa ciò che è costoso cambiare dopo: formato del progetto e registro dei blocchi.

- [x] Formato a cartella `.rqcourse`: `course.json` + un file per lezione + `media/` + `theme/` ([formato-progetto.md](formato-progetto.md))
- [x] `schemaVersion` e migrazioni automatiche, con errore chiaro per i file di versioni più recenti
- [x] Salvataggio incrementale e atomico (riscrive solo i file cambiati)
- [x] Registro dei blocchi con `schema`, `isComplete`, `score` e renderer del player ([blocchi.md](blocchi.md))
- [x] Primi tre blocchi: Testo, Immagine, Quiz (singola, multipla, vero/falso)
- [x] Testi traducibili per lingua in tutto il formato
- [x] Player in JavaScript puro, un solo file ES2017, funziona anche da `file://`
- [x] Client SCORM 1.2 e 2004 (ripreso da SCORM Random Question Studio)
- [x] Regole: completamento, punteggio pesato, soglia, failed oppure incomplete
- [x] `cmi.interactions` nel formato corretto per 1.2 e 2004
- [x] Stato compresso in `suspend_data` con riduzione graduale sotto i 4.096 caratteri
- [x] Tempo attivo e tempo minimo per lezione, sblocco dopo la lezione precedente
- [x] Lingua dall'LMS, selettore, cambio lingua senza perdere i progressi
- [x] LMS finto 1.2 e 2004 che registra le chiamate e controlla i valori
- [x] Export SCORM 1.2, SCORM 2004 e HTML di base, ZIP scritto senza dipendenze
- [x] Corso di esempio it/en in `examples/`

**Gate 1** — `npm test`: il corso di esempio viene esportato in 1.2 e 2004, aperto in un browser
simulato collegato all'LMS finto, completato come farebbe un utente (scelta della lingua, lezioni,
quiz, tempo minimo) e ripreso dallo stato salvato. Superato.

Verifica manuale consigliata prima della fase 2: caricare `out/esempio-scorm12.zip` e
`out/esempio-scorm2004.zip` (creati con `npm run export:example`) su SCORM Cloud.

## Fase 2 — Editor ✅

L'app Electron e la schermata Contenuti del mockup.

- [x] Guscio Electron: `main.js` e `preload.js` sottili, tutto il resto in moduli riusabili (per un eventuale passaggio a Tauri)
- [x] Apri / nuovo progetto (cartella `.rqcourse`), progetti recenti
- [x] Stile del mockup: Archivo Black per i titoli, etichette monospazio in maiuscoletto, giallo primario, turchese accento, card grandi con numero in filigrana
- [x] Barra in alto: nome progetto, schede, stato salvataggio, annulla/ripristina, lingua, Anteprima, Export SCORM
- [x] Colonna lezioni: card numerate e trascinabili, scheda dati del corso, «+ Nuova lezione»
- [x] Colonna blocchi: card per blocco, «+» tra i blocchi con griglia dei tipi, trascinamento, duplica, elimina
- [x] Testo ricco TipTap direttamente nella card; «/» apre il menu dei blocchi
- [x] Pannello proprietà generato dallo `schema` dei blocchi (ogni blocco può sostituirlo con il suo `editor`)
- [x] Annulla/ripristina su tutto (pila di comandi sul modello del progetto)
- [x] Salvataggio automatico con `ProjectStore`; Cmd+S, Cmd+Z, Cmd+Shift+Z, Cmd+D, Cmd+P
- [x] Copia di blocchi tra lezioni
- [x] Anteprima a destra: lo stesso player del pacchetto in un iframe, desktop o mobile, sul blocco selezionato
- [x] Import media nella cartella `media/` del progetto (copia, nome univoco)

**Gate 2** — Il corso di esempio si ricrea da zero nell'app, si esporta e passa lo stesso test
del gate 1; dopo una modifica, `git diff` sulla cartella del progetto è leggibile.

Versione automatica: `npm run test:ui` apre l'app vera su una copia del corso di esempio, crea
una lezione con testo e quiz usando l'interfaccia (griglia dei blocchi, «/», annulla/ripristina,
duplica, elimina, cambio lingua), controlla i file salvati su disco e li esporta. Superato.
Da fare a mano: ricreare tutto il corso di esempio nell'app e caricarlo su SCORM Cloud.

## Fase 3 — Catalogo completo e regole LMS ✅

- [x] Video: MP4 locale, Vimeo, YouTube; poster; visione completa obbligatoria; il video in riproduzione tiene attivo il tempo
- [x] Audio con trascrizione
- [x] Box evidenziato (nota, suggerimento, avvertenza)
- [x] Accordion, Tab, Flashcard con completamento opzionale
- [x] Verifica finale: archivio di domande, quante estrarre, soglia, tentativi, ripeti solo le sbagliate (`finalTest` + `isPassed` nel registro)
- [x] HTML libero in iframe isolato, con una piccola API per completamento e punteggio
- [x] Varianti di layout per Testo e Quiz
- [x] Import di domande da CSV (nella verifica finale)
- [x] Scheda Impostazioni: completamento, origine del punteggio, soglia, failed/incomplete, tempo di inattività, sblocco lezioni

**Gate 3** — Un corso con tutti i blocchi, caricato su SCORM Cloud in 1.2 e 2004, registra
completamento, punteggio e interactions come previsto.

Parte automatica superata: `examples/catalogo-completo.rqcourse` contiene tutti gli undici blocchi;
`test/catalog-e2e.test.js` lo esporta in 1.2 e 2004 e lo completa nel browser simulato con l'LMS
finto (verifica sbagliata, poi ripetizione delle sole domande sbagliate, 9 interactions, passed).
Da fare a mano: caricare `out/catalogo-scorm12.zip` e `out/catalogo-scorm2004.zip`
(`npm run export:example`) su SCORM Cloud.

## Fase 4 — Lingue, temi, export ✅

- [x] Vista affiancata di due lingue (scheda Traduzioni) e indicatore dei testi non tradotti su lezioni e blocchi
- [x] Export e import CSV per i traduttori (chiavi stabili fatte di id, `src/core/translations.js`)
- [x] Sottotitoli VTT per lingua sui video MP4 (schema 3)
- [x] Scheda Design: 4 preset, colori, font incorporati (Inter, Archivo Black), font dei titoli, angoli, logo, CSS del corso e per blocco (classe CSS), con anteprima
- [x] Export HTML standalone: progressi salvati nel browser (localStorage), «Ricomincia da capo», nessuna risorsa esterna salvo i video YouTube/Vimeo
- [x] Test SCORM integrato: l'LMS finto nell'app (1.2 e 2004), chiamate in tempo reale, «Esci e riprendi»

**Gate 4** — Corso it/en su Moodle (versione corrente): l'utente cambia lingua a metà e non perde
i progressi; l'LMS vede un solo corso. L'export HTML funziona offline su Safari iOS.

Parte automatica superata: `test/translations.test.js` (CSV andata e ritorno), `test/html-local.test.js`
(progressi ripresi dal localStorage), sottotitoli nel test del catalogo; il test SCORM integrato è
stato provato nell'app con ripresa della sessione. Da fare a mano: Moodle con cambio di lingua a metà
corso e l'export HTML su Safari iOS in modalità aereo.

## Fase 5 — Rilascio 1.0

- [x] Build macOS universale (Apple Silicon e Intel): `npm run dist:mac`, electron-builder, icona
- [ ] Firma e notarizzazione con account Apple Developer: configurate nel workflow, mancano certificato e secret (vedi [rilascio.md](rilascio.md))
- [x] Release automatica su GitHub con i tag `v*` (in bozza, con i corsi di esempio allegati)
- [x] Controllo delle nuove release all'avvio (al massimo una volta al giorno, solo un avviso)
- [x] Roadmap pubblica su GitHub: [issue con l'etichetta `roadmap`](https://github.com/canardu1/scorminator/issues?q=label%3Aroadmap), voto con 👍
- [x] Guida utente ([guida.md](guida.md)) e corso di esempio scaricabile dalla release
- [ ] Checklist manuale: Moodle, SCORM Cloud, Chrome, Safari, Firefox, Edge, Safari iOS ([checklist-rilascio.md](checklist-rilascio.md))

**Gate 5** — L'app scaricata da GitHub si apre senza avvisi di macOS e la checklist è completa.

Parte automatica superata: l'app universale impacchettata supera la prova dell'interfaccia
(`RQ_APP=… npm run test:ui`) e l'export dall'app installata produce il pacchetto completo. Restano la
firma (serve l'account Apple Developer) e la checklist manuale.

## Dopo la 1.0

Vedi «Dopo la 1.0» in [sviluppo-v1.md](sviluppo-v1.md).
