# Editor SCORM a blocchi — Documento di sviluppo v1

Dec 5, 2026 · @Carlo

## Visione e obiettivi

La v1 è un editor desktop open source (GPLv3) per creare corsi SCORM a blocchi, nativo per Mac, pensato come alternativa gratuita ad Articulate Rise. Si installa e funziona subito: niente abbonamento, niente account, niente cloud obbligatorio.

**Per chi è:** instructional designer, reparti formazione e HR di PMI, consulenti e-learning, enti di formazione (in particolare sicurezza sul lavoro e formazione obbligatoria).

**Obiettivi della v1**

- Creare un corso completo a blocchi ed esportarlo in SCORM 1.2 e 2004 funzionante su Moodle e su SCORM Cloud.
- Risolvere i problemi che Articulate lascia aperti da anni: più lingue in un solo pacchetto, tempo di fruizione credibile, controllo di cosa va all'LMS, progetti veloci e versionabili.
- Mantenere l'identità visiva dell'app attuale: card grandi, titoli enormi, etichette in maiuscoletto.

**Cosa non è la v1**

- Non è un clone di Storyline: niente slide libere, timeline, variabili o trigger complessi.
- Non include il video con checkpoint casuali: resta nel progetto SCORM Random Question Studio, che continua separato.
- Non è un LMS e non ha collaborazione in tempo reale.

## Gap del mercato

Gli utenti Articulate chiedono le stesse funzioni da anni e ricevono quasi sempre la risposta «abbiamo registrato la richiesta». Ogni riga è un problema documentato sul forum della community e la risposta del progetto.

| Problema | Prodotto | Risposta della v1 |
| --- | --- | --- |
| Salvataggi lenti (oltre 10 minuti) e crash su progetti grandi ([discussione](https://community.articulate.com/discussions/discuss/storyline360-extremely-slow-savingopening/799231)) | Storyline | Progetto a cartella JSON, salvataggio incrementale, anteprima che non blocca l'editor |
| Nessuna collaborazione: si lavora su un disco condiviso ([discussione](https://community.articulate.com/discussions/discuss/collaboration-with-a-team/1198480)) | Storyline | Formato testuale versionabile con git o cartelle sincronizzate, un file per lezione |
| Niente CSS o JavaScript personalizzati ([discussione](https://community.articulate.com/discussions/rise-360/rise-360-javascript-css-html-etc)) | Rise | CSS per tema e per blocco, blocco HTML libero, font locali incorporati |
| Corso in più lingue = un pacchetto SCORM per lingua | Storyline, Rise | Un solo SCORM multilingua con tracciamento unico |
| Più sottotitoli sullo stesso video ([discussione](https://community.articulate.com/discussions/articulate-storyline/adding-multi-caption-to-a-video-in-storyline-360)) | Storyline | Tracce di sottotitoli per lingua, generabili con Whisper in locale |
| Tempo minimo non garantito: si scorre fino all'esame ([discussione](https://community.articulate.com/discussions/discuss/storyline-360-collaboration-possibility/962741/replies/962770)) | Storyline, Rise | Tempo minimo per lezione e tempo attivo |
| Ripetere solo le domande sbagliate ([discussione](https://community.articulate.com/discussions/discuss/rise-360-option-to-only-retake-incorrect-quiz-answers/1231926/replies/1239209)) | Rise | Opzione nel blocco Verifica finale |
| Punteggio inviato all'LMS non controllabile ([discussione](https://community.articulate.com/discussions/discuss/why-hasnt-storyline-responded-to-basic-but-important-feature-requests/644355)) | Storyline | Arrotondamento, pesi per blocco, soglia configurabile |
| Visualizzatore offline su mobile ([discussione](https://community.articulate.com/discussions/articulate-storyline/still-waiting-for-an-offline-viewer-for-sl-360-for-ios-y-android)) | Storyline | Export HTML che funziona anche senza LMS e offline |
| Roadmap nascosta ([discussione](https://community.articulate.com/discussions/rise-360/is-there-a-list-of-the-features-that-are-being-planned-to-be-added-to-rise)) | Tutti | Roadmap pubblica su GitHub, voto con le reazioni alle issue |
| Storyline non gira su Mac | Storyline | App nativa macOS, poi Windows e Linux |

## Funzionalità della v1

La v1 si chiude con dodici funzioni must have. Tutto il resto va dopo la 1.0.

**Must have**

1. App nativa macOS (Apple Silicon e Intel), firmata e notarizzata.
2. Editor a blocchi con trascinamento, duplica, annulla/ripristina e salvataggio automatico.
3. Catalogo di blocchi base (vedi sotto), compreso il video semplice.
4. Export SCORM 1.2 e SCORM 2004 (4a edizione).
5. Più lingue in un solo pacchetto SCORM, con export e import CSV per i traduttori.
6. Sottotitoli per lingua sui video (file VTT importati).
7. Controllo di cosa va all'LMS: punteggio, soglia di superamento, regole di completamento, `cmi.interactions`.
8. Tempo minimo per lezione e tempo attivo.
9. Test SCORM integrato: un LMS finto nell'app che mostra in tempo reale le chiamate.
10. Export HTML standalone, utilizzabile offline e senza LMS.
11. Formato del progetto a cartella JSON, versionabile.
12. Temi con colori, font, logo e CSS personalizzato; 4 temi preimpostati.

**Dopo la 1.0**

- Build Windows e Linux.
- Sottotitoli generati in automatico con Whisper in locale.
- Modelli di corso e di lezione, blocchi salvati.
- Import di domande da GIFT ed Excel, bozze di lezione da PDF e PowerPoint.
- Blocchi interattivi: punti cliccabili su immagine, trascina e rilascia, scenario a scelte.
- Blocco Scena con posizionamento libero, stati, trigger semplici e animazioni di entrata.
- Report di accessibilità prima dell'export.
- xAPI e cmi5.
- Assistente AI opzionale (domande, traduzioni, bozze dal video).
- Video a 360°.
- Blocco video con checkpoint casuali, portato da SCORM Random Question Studio.

## Architettura

Editor e player sono due programmi separati che condividono il formato del progetto e il registro dei blocchi. Il player è l'unico codice che finisce nel pacchetto SCORM.

**Scelte tecniche**

- **Electron** per l'editor: il renderer attuale è JavaScript puro e l'anteprima deve mostrare lo stesso player HTML che finisce nel pacchetto. Tauri resta un'opzione per ridurre il peso dell'app, con un costo di migrazione basso perché il codice legato a Electron è solo `main.js` e `preload.js`.
- **Player in JavaScript puro**, senza framework, per pacchetti leggeri e compatibili con gli LMS più vecchi.
- **Editor di testo ricco** con TipTap (basato su ProseMirror) per scrivere direttamente dentro le card.
- **Processi esterni** per i lavori pesanti: ffmpeg per i video, in futuro Whisper per i sottotitoli.

**Registro dei blocchi**

Ogni tipo di blocco è un modulo che espone le stesse funzioni, sia nell'editor sia nel player:

- `schema`: le proprietà del blocco, con valori predefiniti e quali testi sono traducibili;
- `editor`: come si disegna e si modifica dentro la card;
- `render`: come si disegna nel player;
- `isComplete(state)`: quando il blocco conta come completato;
- `score(state)`: punteggio e interactions da inviare all'LMS (solo per i blocchi valutati).

Aggiungere un tipo di blocco significa aggiungere un modulo, senza toccare il core.

**Formato del progetto**

Un progetto è una cartella, non un file unico: ogni lezione è un file JSON, i media stanno in una sottocartella. Così il salvataggio scrive solo ciò che è cambiato e git mostra differenze leggibili.

```
mio-corso.scormstudio/
  course.json        metadati, lingue, tema, regole SCORM
  lessons/
    01-introduzione.json
    02-dpi.json
  media/
    modulo-dpi.mp4
    modulo-dpi.it.vtt
    modulo-dpi.en.vtt
  theme/
    custom.css
```

Ogni testo traducibile è un oggetto per lingua fin dal primo giorno:

```json
{
  "schemaVersion": 1,
  "id": "lez-02",
  "title": { "it": "DPI e rischi specifici", "en": "PPE and specific risks" },
  "minTimeSeconds": 600,
  "blocks": [
    { "id": "b1", "type": "text", "html": { "it": "<h2>Cosa sono i DPI</h2>…", "en": "…" } },
    { "id": "b2", "type": "video", "src": { "it": "media/modulo-dpi.mp4" },
      "captions": { "it": "media/modulo-dpi.it.vtt", "en": "media/modulo-dpi.en.vtt" },
      "requireFullWatch": true }
  ]
}
```

**Codice riusato da SCORM Random Question Studio**

Il nuovo progetto parte da un repository separato. Dal progetto esistente si riprendono il client SCORM (ricerca dell'API, chiamate 1.2 e 2004, calcolo del tempo di sessione), la generazione del manifest, il sistema di temi e la lettura dei link Vimeo. I progetti salvati con l'app attuale non vengono importati nella v1.

## Catalogo dei blocchi v1

La v1 ha undici tipi di blocco. Tre sono valutati e inviano punteggio e interactions all'LMS.

| Blocco | Proprietà principali | Completato quando | Valutato |
| --- | --- | --- | --- |
| Testo | Testo ricco (titoli, grassetto, elenchi, link), variante di layout | Visualizzato | No |
| Immagine | File, testo alternativo, didascalia, larghezza | Visualizzato | No |
| Video | MP4 locale, Vimeo o YouTube; poster; sottotitoli per lingua; visione completa obbligatoria | Visualizzato, oppure visto fino alla fine | No |
| Audio | File, trascrizione | Visualizzato, oppure ascoltato fino alla fine | No |
| Box evidenziato | Tipo (nota, suggerimento, avvertenza), testo | Visualizzato | No |
| Accordion | Sezioni con titolo e testo ricco | Tutte le sezioni aperte (opzionale) | No |
| Tab | Schede con titolo e testo ricco | Tutte le schede viste (opzionale) | No |
| Flashcard | Carte con fronte e retro | Tutte le carte girate (opzionale) | No |
| Quiz | Risposta singola, multipla o vero/falso; feedback; tentativi | Risposto, oppure risposto correttamente | Sì |
| Verifica finale | Archivio di domande, quante estrarre, soglia, tentativi, ripeti solo le sbagliate | Superata | Sì |
| HTML libero | Codice HTML, CSS e JS isolato | Visualizzato | Opzionale, tramite una piccola API |

Ogni blocco ha anche: un id stabile, un'etichetta interna visibile solo nell'editor e una classe CSS personalizzabile. Ogni lezione ha un tempo minimo opzionale e una regola di sblocco (libera, oppure dopo la lezione precedente).

## Runtime SCORM

Il player scrive all'LMS solo ciò che le regole del corso stabiliscono, e lo scrive spesso: ogni 30 secondi e a ogni cambio di lezione, oltre che alla chiusura.

**Campi usati**

| Dato | SCORM 1.2 | SCORM 2004 |
| --- | --- | --- |
| Completamento | `cmi.core.lesson_status` (completed, incomplete, passed, failed) | `cmi.completion_status` |
| Superamento | Incluso in `lesson_status` | `cmi.success_status` |
| Punteggio | `cmi.core.score.raw`, `min`, `max` | `cmi.score.raw`, `min`, `max`, `scaled` |
| Tempo della sessione | `cmi.core.session_time` (HHHH:MM:SS) | `cmi.session_time` (durata ISO 8601) |
| Risposte | `cmi.interactions.n.*` | `cmi.interactions.n.*` |
| Stato salvato | `cmi.suspend_data` (massimo 4.096 caratteri) | `cmi.suspend_data` (massimo 64.000 caratteri) |
| Lingua dell'utente | `cmi.student_preference.language` | `cmi.learner_preference.language` |

**Regole configurabili per corso**

- Completamento: tutte le lezioni completate, oppure verifica finale superata, oppure entrambe.
- Punteggio: dalla sola verifica finale, oppure media pesata dei blocchi valutati; arrotondamento all'intero.
- Soglia di superamento in percentuale.
- Cosa inviare in caso di mancato superamento (failed oppure incomplete), perché alcuni LMS bloccano i nuovi tentativi dopo un failed.

**Stato salvato compresso**

Lo stato (blocchi completati, risposte, tempi, lingua scelta) viene serializzato in modo compatto e compresso prima di finire in `suspend_data`. In SCORM 1.2 il limite è 4.096 caratteri: il player controlla la dimensione prima di scrivere e, se serve, rinuncia ai dettagli meno importanti (per esempio i tempi per blocco) invece di perdere tutto.

**Tempo attivo**

Il player conta due tempi: quello con il corso aperto e quello attivo. Il tempo attivo si ferma quando la scheda non è visibile, quando non ci sono interazioni per un numero di minuti configurabile (predefinito 5) e quando un video è in pausa. Il tempo minimo di una lezione si misura sul tempo attivo. All'LMS va il tempo attivo come `session_time`, mentre il tempo con il corso aperto resta nello stato salvato per eventuali report.

**Più lingue in un solo pacchetto**

1. All'avvio il player legge la lingua preferita dall'LMS; se il corso la contiene, la usa.
2. Altrimenti mostra un selettore, oppure usa la lingua predefinita del corso (configurabile).
3. La lingua scelta resta nello stato salvato; l'utente può cambiarla dal menu senza perdere i progressi.
4. Completamento, punteggio e tempo sono unici per tutte le lingue: l'LMS vede un solo corso.

## Interfaccia dell'editor

L'interfaccia mantiene lo stile dell'app attuale e segue il [mockup della schermata Contenuti](images/mockup-contenuti.png) ([versione interattiva](https://claude.ai/artifact/3PmbTf6wU2Q9ohUgsP6Nx1)): sfondo scuro, card grandi, titoli in Archivo Black, etichette in maiuscoletto monospazio, giallo come colore primario e turchese come accento.

**Layout**

- **Barra in alto**: nome del progetto, schede Contenuti / Design / Impostazioni / Export, stato del salvataggio, annulla e ripristina, selettore di lingua, Anteprima ed Export SCORM.
- **Colonna sinistra**: struttura del corso, con le lezioni come card numerate e trascinabili, più una scheda con i dati del corso.
- **Colonna centrale**: i blocchi della lezione aperta, come card grandi con etichetta del tipo e numero in filigrana. Tra due blocchi un pulsante «+» apre una griglia di riquadri per scegliere il tipo.
- **Colonna destra, attivabile**: anteprima del player sul blocco selezionato (desktop o mobile) e proprietà del blocco.

**Interazioni**

- Testo modificato direttamente nella card; digitare «/» apre il menu dei blocchi.
- Trascinamento di blocchi e lezioni; duplica e copia tra lezioni.
- Annulla e ripristina su tutto, salvataggio automatico.
- Scorciatoie: Cmd+S salva, Cmd+Z / Cmd+Shift+Z, Cmd+D duplica, Cmd+P anteprima.
- Vista affiancata di due lingue con indicatore dei testi non tradotti.

**Schede**

- **Design**: tema, colori, font, logo, CSS personalizzato, con anteprima.
- **Impostazioni**: lingue, regole di completamento e punteggio, tempo minimo, tempo di inattività.
- **Export**: SCORM 1.2, SCORM 2004, HTML standalone, test SCORM integrato.

**Preset nella v1**

- I 4 temi dell'app attuale (Dark, Corporate Blue, Academy Warm, Minimal Light), estesi a tutti i blocchi.
- Varianti di layout per i blocchi Testo e Quiz.
- Import di domande da CSV.

## Roadmap

Lo sviluppo procede in cinque fasi in sequenza: si passa alla successiva solo quando il test del gate funziona. Il dettaglio di ogni fase, con lo stato aggiornato, è in [roadmap.md](roadmap.md).

| Fase | Contenuto | Gate |
| --- | --- | --- |
| 1. Fondamenta | Formato del progetto, registro dei blocchi, player, runtime SCORM, export | Corso di esempio multilingua esportato in 1.2 e 2004 e completato con l'LMS finto, con ripresa dallo stato salvato |
| 2. Editor | App Electron, schermata Contenuti, testo ricco, annulla/ripristina, salvataggio automatico, anteprima | Il corso di esempio si ricrea da zero nell'app e si esporta |
| 3. Catalogo e regole LMS | Gli altri otto blocchi, verifica finale, scheda Impostazioni | Corso con tutti i blocchi corretto su SCORM Cloud, in 1.2 e 2004 |
| 4. Lingue, temi, export | Traduzioni e CSV, sottotitoli, scheda Design, HTML offline, test SCORM integrato | Corso it/en su Moodle con cambio di lingua senza perdere i progressi |
| 5. Rilascio 1.0 | Firma e notarizzazione, release automatiche, aggiornamenti, roadmap pubblica | L'app scaricata da GitHub si apre senza avvisi e passa la checklist |

Le fasi non hanno date: la durata dipende dal tempo disponibile. La fase 1 è quella che decide tutto il resto, perché fissa il formato del progetto e il registro dei blocchi.

**Nota sul mockup.** Il mockup mostra anche il blocco «Video + checkpoint» e il suo pannello di proprietà: serve solo a dare l'idea dello stile. Quel blocco resta fuori dalla v1, come indicato sopra in «Cosa non è la v1».

## Test, distribuzione, licenza e rischi

**Test**

- Test automatici del player con un'API SCORM simulata (1.2 e 2004): completamento, punteggio, interactions, ripresa dallo stato salvato, limite di 4.096 caratteri.
- Test di export: ogni pacchetto deve avere un manifest valido e aprirsi nel test SCORM integrato.
- Prima di ogni release: prova manuale su Moodle (versione corrente) e su [SCORM Cloud](https://rusticisoftware.com/products/scorm-cloud/), con un corso di esempio multilingua.
- Browser: Chrome, Safari, Firefox, Edge, Safari su iOS.

**Distribuzione**

- Release su GitHub con build automatica (come oggi con il workflow di release).
- App firmata e notarizzata con un account Apple Developer, per evitare l'avviso di macOS che oggi appare all'apertura.
- Aggiornamenti tramite il controllo delle release GitHub all'avvio.

**Licenza**

- Editor sotto GPLv3, come i progetti attuali.
- Player e file generati con un'eccezione di licenza (come `LICENSE-output-exception` di oggi), così i corsi esportati restano dell'autore e possono essere distribuiti con qualsiasi licenza.

**Rischi**

| Rischio | Effetto | Contromisura |
| --- | --- | --- |
| LMS che interpretano SCORM in modo diverso | Corsi che non registrano il completamento | Test su Moodle e SCORM Cloud a ogni release; opzioni per i casi noti (failed contro incomplete) |
| `suspend_data` oltre i 4.096 caratteri in SCORM 1.2 | Progressi persi | Compressione, controllo della dimensione, salvataggio parziale |
| Schema dei blocchi cambiato dopo la v1 | Progetti vecchi illeggibili | `schemaVersion` e migrazioni automatiche fin dalla prima versione |
| Ambito che cresce verso Storyline | La v1 non esce mai | Lista must have chiusa; Scena e interazioni avanzate dopo la 1.0 |
| Una sola persona sul progetto | Rallentamenti e manutenzione | Roadmap pubblica, issue chiare per contributi esterni, architettura a moduli |
