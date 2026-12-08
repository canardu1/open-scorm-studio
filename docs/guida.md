# Guida di Open SCORM Studio

Open SCORM Studio crea corsi e-learning a blocchi e li esporta in SCORM 1.2, SCORM 2004 o HTML.
Un corso è una cartella `.scormstudio` sul tuo computer: puoi copiarla, metterla in un cloud o in git.
L'editor è in italiano e in inglese (*Vista → Lingua dell'interfaccia*). [English](guide.md)

## Installazione

1. Scarica `Open-SCORM-Studio-<versione>-universal.dmg` dalla pagina
   [Releases](https://github.com/canardu1/open-scorm-studio/releases) (va bene per Mac Apple Silicon e Intel).
2. Apri il file .dmg e trascina Open SCORM Studio nella cartella Applicazioni.
3. **Primo avvio.** L'app non è firmata con un certificato Apple, quindi macOS la blocca la prima volta
   («Apple non può verificare…»). Chiudi l'avviso, poi apri *Impostazioni di Sistema → Privacy e sicurezza*,
   scorri in fondo e scegli **Apri comunque** accanto a Open SCORM Studio. Serve una volta sola.
   In alternativa, dal Terminale: `xattr -dr com.apple.quarantine "/Applications/Open SCORM Studio.app"`.
4. Quando esce una nuova versione, l'app lo segnala all'avvio con un link per scaricarla.
   Per aggiornare basta sostituire l'app (e ripetere il passo 3): i corsi non cambiano.

## Il primo corso

- **Nuovo corso** crea la cartella del corso dove scegli tu. **Apri il corso di esempio** ne apre una copia
  da esplorare senza rischi.
- Il lavoro si salva da solo mentre scrivi. ⌘Z annulla, ⇧⌘Z ripristina.
- La colonna di sinistra elenca le lezioni: trascinale per riordinarle. Al centro ci sono i blocchi della
  lezione: scrivi direttamente dentro le card, trascinale per spostarle, tieni premuto ⌥ per copiarle.
- Il pulsante **+** tra due blocchi (oppure **/** in un testo vuoto) apre la griglia dei blocchi.
- A destra c'è l'anteprima del player sul blocco selezionato e, sotto, le sue proprietà.
  **Anteprima** (⌘P) la apre a schermo intero.

## I blocchi

| Blocco | A cosa serve |
|---|---|
| Testo | Paragrafi con titoli, grassetto, elenchi e link |
| Immagine | Immagine con testo alternativo e didascalia, anche diversa per lingua |
| Video | File MP4, Vimeo o YouTube; copertina, sottotitoli .vtt per lingua, «visto fino alla fine» |
| Audio | File audio con trascrizione, «ascoltato fino alla fine» |
| Box evidenziato | Nota, suggerimento o avvertenza |
| Accordion, Tab, Flashcard | Contenuti da aprire o girare; possono richiedere di aprirli tutti |
| Quiz | Risposta singola, multipla o vero/falso, con feedback e tentativi |
| Verifica finale | Archivio di domande, estrazione casuale, soglia, tentativi, «ripeti solo le sbagliate» |
| HTML libero | Codice tuo in un riquadro isolato; `OSS.complete()` e `OSS.score(0..1)` per l'LMS |

Le domande della verifica finale si possono importare da CSV (**Importa da CSV…**): il modello è
`docs/domande-esempio.csv` (colonne `domanda; tipo; corrette; risposte…`).

## Lingue e traduzioni

- Le lingue del corso si gestiscono in **Impostazioni**. Il menu in alto sceglie la lingua che stai modificando:
  i campi ancora vuoti mostrano il testo della lingua predefinita in grigio.
- Lezioni e blocchi con testi mancanti hanno l'etichetta **«N da tradurre»**.
- La scheda **Traduzioni** mette la lingua predefinita accanto a quella da tradurre, testo per testo.
  **Esporta CSV…** crea un file per i traduttori (una colonna per lingua, si apre con Excel);
  **Importa CSV…** lo rilegge: la colonna «id» non va toccata, le celle vuote non cancellano nulla.
- Nel pacchetto finisce un solo corso con tutte le lingue: l'utente sceglie la lingua (o la prende
  dall'LMS) e può cambiarla a metà senza perdere i progressi.

## Aspetto

La scheda **Design** ha quattro temi pronti, i colori, il font del testo e dei titoli, gli angoli, il logo
e un CSS personalizzato, con l'anteprima accanto. Per un solo blocco: scrivi una **Classe CSS** nelle sue
proprietà e usala nel CSS. I font «incorporati» vengono copiati nel pacchetto, così il corso non scarica
nulla da internet.

## Regole per l'LMS

In **Impostazioni** scegli quando il corso è completato (tutte le lezioni, verifica superata o entrambe),
da dove viene il punteggio, la soglia di superamento, cosa inviare se l'utente non supera, ogni quanto
salvare e dopo quanti minuti di inattività il tempo smette di contare.

## Lezioni in sequenza

Sotto il titolo di ogni lezione:

- **Tempo minimo**: quanti minuti di attività servono per completare la lezione (0,5 = 30 secondi).
- **Per andare avanti**: *Subito*, oppure *Dopo aver completato questa lezione*. Con la seconda le lezioni
  successive restano bloccate finché l'utente non ha visto tutti i blocchi e passato il tempo minimo.

**Impostazioni → Lezioni in sequenza** applica la seconda scelta a tutte le lezioni.

Per un video o un audio da seguire per intero, spunta **Completato solo se visto fino alla fine** nel blocco:
non si può saltare in avanti e la lezione si completa solo a fine video. Non serve un tempo minimo.

Nel corso il pulsante **Lezione successiva** si riempie man mano e dice cosa manca («Lezione successiva
tra 25s», «Completa le attività (1/3)», «Guarda il video fino alla fine (2:15 rimasti)»). L'anteprima
dell'editor mostra le stesse regole.

## Provare ed esportare

- **Export → Avvia il test SCORM** apre il corso come lo vedrà l'LMS e mostra ogni chiamata in tempo
  reale. **Esci e riprendi** simula un utente che chiude e torna più tardi. I valori rifiutati sono in rosso.
- **Export SCORM 2004** è la scelta consigliata; **SCORM 1.2** per gli LMS più vecchi (lo stato salvato è
  limitato a 4.096 caratteri). **HTML** crea un sito da aprire nel browser, anche offline: i progressi
  restano salvati in quel browser.
- Il pacchetto .zip si carica nell'LMS così com'è.

## Limiti noti

- YouTube e Vimeo non permettono di impedire i salti in avanti; nell'export HTML aperto con doppio clic
  YouTube può non partire (dentro un LMS funziona).
- Per ora solo macOS. Windows e Linux sono nella [roadmap](roadmap.md).
