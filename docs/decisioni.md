# Decisioni

Scelte prese durante lo sviluppo che il documento di sviluppo lasciava aperte.
Ogni voce dice cosa si è deciso e perché; si possono rimettere in discussione.

## Fase 1

**Nome.** L'app si chiama «Open SCORM Studio» (repository e pacchetto npm `open-scorm-studio`); fino
alla 1.0.0 si chiamava «RQ Studio». I corsi sono cartelle `.scormstudio` (prima `.rqcourse`, mai usate
per corsi veri), le classi CSS del player hanno il prefisso `oss-` e l'HTML libero usa `OSS.complete()`.
Il nome si cambia in `package.json` (`productName`) e in `src/player/`. Al primo avvio l'app copia le
preferenze dalla cartella dati di «RQ Studio».

**File delle lezioni con il nome dell'id, non numerati.** Il documento mostrava `01-introduzione.json`.
Con il numero nel nome, riordinare le lezioni rinominerebbe molti file e sporcherebbe le differenze
in git. L'ordine sta in `course.json`; il file si chiama come l'id della lezione.

**Moduli ES ovunque, player in un solo file.** Il codice è in moduli ES condivisi tra editor,
export e player. Il player viene unito da esbuild in un unico script classico ES2017: niente
`type="module"`, così funziona anche aperto da `file://` (export HTML) e negli LMS che caricano il
pacchetto in iframe. Niente supporto per Internet Explorer.

**ZIP scritto in casa.** L'app precedente usava il comando `zip` di macOS, che su Windows non c'è.
`src/export/zip.js` scrive lo ZIP senza dipendenze, comprime i file di testo e legge i video a
pezzi. Limite: 4 GB per pacchetto (niente ZIP64), più che sufficiente per un pacchetto SCORM.

**Media traducibili.** Le proprietà `media` possono essere per lingua (un'immagine con testo in
italiano e una in inglese), come `src` nell'esempio del documento.

**Tempo attivo con video.** Il documento dice che il tempo attivo si ferma «quando un video è in
pausa». Interpretazione: un video in riproduzione conta come attività continua (chi guarda 20
minuti di video senza toccare nulla è attivo); quando il video è in pausa valgono le regole normali
di inattività. Fermare il tempo a ogni pausa penalizzerebbe chi legge il testo sotto il video.

**Salti di tempo.** Un intervallo lungo tra due conteggi (computer in stop) vale al massimo 5
secondi, così il tempo minimo non si raggiunge chiudendo il portatile.

**Quiz con «completato quando risposto correttamente».** Il blocco si completa anche quando i
tentativi finiscono, altrimenti chi sbaglia resterebbe bloccato nel corso.

**Superamento.** Il punteggio decide «superato/non superato» quando il corso è completato oppure
quando tutte le domande che contano hanno un esito definitivo. Prima di allora lo stato resta
`incomplete` / `unknown`.

**Mancato superamento in SCORM 2004.** Con `onFail: incomplete`, in 2004 si invia
`success_status = unknown` (il completamento resta quello reale); in 1.2 `lesson_status = incomplete`.

**Interactions come registro.** Ogni tentativo aggiunge una nuova interaction (come prevede SCORM
1.2 e come accetta il 2004), invece di sovrascrivere la precedente. Nelle risposte SCORM 1.2 le
opzioni sono lettere (a, b, c…) nell'ordine dell'editor; in 2004 si usano gli id delle risposte.

**Uscita.** Alla chiusura il player imposta `exit = suspend` se il corso non è completato, così
l'LMS conserva lo stato per la ripresa.

**Stato salvato.** Chiavi corte e compressione LZW (solo caratteri base64url). Se supera il limite,
prima si rinuncia al tempo «corso aperto» e alle risposte selezionate, poi allo stato dei blocchi
non valutati delle lezioni già completate. Completamenti delle lezioni, tempi attivi ed esiti delle
domande restano sempre.

**Mockup.** Il blocco «Video + checkpoint» visibile nel mockup non fa parte della v1.

## Fase 2 — Editor

**Preact invece di React.** Stessa API con JSX, 4 kB, nessuna dipendenza in più. L'editor è un
solo bundle esbuild (`scripts/build-editor.js`); i font (Archivo Black, Inter) sono inclusi
localmente, l'app non scarica nulla.

**Protocollo `rq://`.** L'interfaccia, i media del progetto e l'anteprima sono serviti da un
protocollo privilegiato: `rq://app/` per l'editor, `rq://w<n>/media/…` per i file della
finestra `n`, `rq://w<n>/preview/` per il player con un `course-data.js` generato al volo.
Il renderer non ha accesso a Node (sandbox + `preload.cjs`), e l'anteprima usa lo stesso player
del pacchetto esportato.

**Annulla/ripristina nel modello.** Ogni modifica è una funzione pura sul progetto
(`src/editor/model/commands.js`); lo store tiene la pila (300 passi). Le modifiche allo stesso
campo entro 1,2 secondi diventano un solo passo, così annulla toglie una parola digitata e non
una lettera. TipTap ha il suo annulla disattivato: c'è una sola pila per tutto.

**Salvataggio automatico.** 700 ms dopo l'ultima modifica, con `ProjectStore` (riscrive solo i
file cambiati). Alla chiusura della finestra l'editor salva prima di uscire.

**Testi non tradotti.** Nella lingua secondaria un campo vuoto mostra come segnaposto il testo
della lingua predefinita («IT: …»), invece di copiarlo: il file resta onesto su cosa è tradotto.

**Corso di esempio dall'app.** «Apri il corso di esempio» ne crea una copia in
`~/Documents/Open SCORM Studio/`, così l'originale nel repository non viene modificato.

**Prove dell'interfaccia.** Con le variabili `RQ_OPEN`, `RQ_SCREENSHOT`, `RQ_COMMANDS`,
`RQ_SCRIPT` e `RQ_USER_DATA` l'app si apre su un progetto, esegue comandi o uno script nella
finestra, salva una schermata ed esce, senza toccare i progetti recenti dell'utente.

## Fase 3 — Catalogo e regole LMS

**Schema 2.** Il Quiz ha la proprietà `layout` (griglia, elenco, card): i file della versione 1
ricevono `layout: "grid"` alla lettura. I nuovi tipi di blocco non richiedono migrazioni, ma un'app
vecchia non li conoscerebbe: per questo la versione sale comunque.

**Verifica finale e tentativi.** Come il Quiz, la verifica conta come completata per la lezione
anche quando i tentativi finiscono senza superarla, così nessuno resta bloccato. «Superata» è
un'altra cosa (`isPassed`) ed è quella che usano le regole «corso completato quando la verifica è
superata». La soglia della verifica decide se è superata; la soglia del corso decide passed/failed
per l'LMS: di solito coincidono.

**Estrazione delle domande.** Le domande estratte restano nello stato salvato: riaprendo il corso
si ritrovano le stesse. Con «ripeti solo le sbagliate» il punteggio è sempre calcolato su tutte le
domande estratte all'inizio; ogni tentativo invia all'LMS un'interaction per ogni domanda
riproposta, con id `<blocco>.<domanda>`.

**Video YouTube e Vimeo.** Nessuna libreria esterna: si parla con i player via `postMessage`
(API iframe di YouTube e Vimeo) per sapere quando il video parte, si ferma e finisce. Non si può
impedire di saltare in avanti come con un MP4 locale: «visto fino alla fine» significa che il
player ha segnalato la fine. YouTube può rifiutarsi di funzionare dentro pagine aperte da
`file://` (export HTML aperto con doppio clic); dentro un LMS funziona.

**MP4 locale e visione completa.** Si conta solo l'avanzamento continuo: chi prova a saltare in
avanti oltre il punto già visto torna indietro. La posizione raggiunta resta nello stato salvato.

**HTML libero.** iframe `srcdoc` con `sandbox="allow-scripts …"` ma senza `allow-same-origin`:
il codice non vede il corso né l'API SCORM. Parla solo con `OSS.complete()` e `OSS.score(0..1)`;
i clic dentro il riquadro tengono attivo il tempo. Conta nel punteggio solo se l'autore lo chiede.

**Import CSV.** Una riga per domanda (`domanda; tipo; corrette; risposte…`), separatore
riconosciuto da solo, virgolette come Excel. Le righe sbagliate non bloccano le altre: l'editor
elenca gli errori con il numero di riga. I testi vanno nella lingua che si sta modificando. Esempio: `docs/domande-esempio.csv`.

**Anteprima di audio e video.** Il protocollo `rq://` risponde alle richieste `Range`: senza,
Chromium non permette di spostarsi nel video.

## Fase 4 — Lingue, temi, export

**Chiavi delle traduzioni.** Ogni testo ha una chiave fatta di id (`block.<id>.answers.<idRisposta>.text`),
mai di posizioni: un CSV restituito dal traduttore dopo che l'autore ha spostato blocchi o risposte
si applica ancora al testo giusto. Le righe di testi eliminati vengono ignorate e segnalate; le celle
vuote non cancellano nulla. L'import intero è un solo passo da annullare.

**«Da tradurre».** Un testo è da tradurre quando c'è nella lingua predefinita ed è vuoto nella lingua
scelta. Non si segnalano testi tradotti ma poi cambiati nell'originale: servirebbe uno storico delle
versioni, e i falsi allarmi costerebbero più del beneficio.

**Font incorporati.** Solo font con licenza OFL presi da npm (`@fontsource`), copiati in `fonts/` solo se
il tema li usa. Nessun font da Google o da altri server: il corso deve funzionare offline e senza
tracciamenti. Il font dei titoli è separato dal testo; «Come il testo» mantiene l'aspetto di prima.

**Export HTML.** Il player usa un piccolo LMS locale con la forma di SCORM 2004 che scrive nel
localStorage (chiave `oss-course:<id corso>`): il runtime resta uno solo. Le interactions non vengono
conservate. Se il browser non concede lo storage (navigazione privata di alcuni browser) il corso
funziona come prima, senza salvare.

**Test SCORM integrato.** Una pagina servita da `rq://` installa l'LMS finto e apre il player in un
iframe dello stesso indirizzo, come fa un LMS; le chiamate arrivano all'editor con `postMessage`.
Usa i dati del corso come nel pacchetto (regole di sblocco vere), non quelli dell'anteprima.

## Fase 5 — Rilascio

**Niente aggiornamento automatico.** L'app controlla l'ultima release su GitHub (al massimo una volta al
giorno, nessun dato inviato oltre alla richiesta) e mostra un avviso con il link. Un aggiornamento
automatico (Squirrel) richiederebbe l'app firmata e un canale di distribuzione in più da mantenere; il
salto si può fare dopo la 1.0 se servirà.

**Release in bozza.** Il workflow crea la release come bozza: la pubblicazione, che fa partire gli avvisi
nelle app installate, resta una scelta manuale dopo aver letto la checklist.

**Pacchetti npm solo per lo sviluppo.** Il processo principale usa solo Node ed Electron, il renderer e il
player sono bundle: l'app impacchettata non contiene `node_modules` (≈ 490 MB l'app universale, quasi tutto
Electron per le due architetture).

**Niente firma Apple.** L'app si distribuisce solo dalle release di GitHub, per chi la cerca, senza
account Apple Developer. Ha la firma ad-hoc (necessaria su Apple Silicon) e senza runtime protetto, che
servirebbe solo alla notarizzazione; al primo avvio l'utente conferma da *Privacy e sicurezza*. Il
workflow non usa più secret di firma.

## Dopo la 1.0

**Per andare avanti (schema 4).** Fino alla 1.0.2 la regola stava sulla lezione da aprire
(`unlock: after-previous`, «si apre dopo la precedente»). Provandola, l'autore l'ha messa sulla lezione
da completare, che è il modo naturale di pensarla («questa va vista tutta prima di andare avanti»).
Ora la regola è `advance` sulla lezione stessa: con `after-complete` tutte le lezioni successive restano
bloccate finché questa non è completata, così non si salta passando dal menu. «Lezioni in sequenza»
nelle Impostazioni la mette su tutte. La migrazione ha bisogno della lezione precedente, quindi non si
fa file per file ma dopo la lettura di tutte le lezioni (`linkLessons()`).

**Anteprima con le regole vere.** L'anteprima dell'editor apriva tutte le lezioni, quindi il blocco
non si vedeva mai e l'autore pensava che non funzionasse. Ora mostra il pulsante in attesa e le lezioni
bloccate come nel corso esportato; l'editor apre comunque la lezione selezionata
(`setCurrentLesson(id, { force: true })`).
