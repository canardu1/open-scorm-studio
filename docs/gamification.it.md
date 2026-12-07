# Roadmap della gamification

[English](gamification.md) · Roadmap principale: [README](../README.it.md#roadmap)

Elementi di gioco per i corsi di Open SCORM Studio. Tutto deve funzionare **dentro un normale pacchetto
SCORM**, senza un nostro server: punti, badge e avanzamento restano nello stato del corso
(`suspend_data`) e ciò che conta va all'LMS come punteggio, obiettivi e interactions.
Non ci sono ancora date: l'ordine segue i voti sulle issue.

## G1 — Punti, badge, livelli

- **Punti (XP)** per blocchi completati, risposte giuste e lezioni finite, con valori scelti dall'autore
- **Badge** con regole semplici: lezione completata, quiz senza errori, N risposte giuste di fila,
  verifica superata al primo tentativo. In SCORM 2004 ogni badge può essere anche un obiettivo dell'LMS
- **Livelli** in base ai punti, con barra di avanzamento nel player
- **Feedback** quando si ottiene qualcosa: animazione, suono (facoltativo), breve messaggio
- **Sezione «Gamification»** in Impostazioni, spenta di default, e schermata di riepilogo a fine corso

## G2 — Meccaniche di gioco nei blocchi

- **Quiz a tempo** e **vite** nella verifica finale (finite le vite si ricomincia)
- **Quiz show**: domande una alla volta con conto alla rovescia e punteggio
- **Piccoli giochi di parole e memoria**: memory (coppie di carte), cruciverba, crucipuzzle, impiccato
- **Ordina e abbina**, insieme al trascina e rilascia ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- **Scenari a scelte con punteggio**: ogni scelta cambia punti e finale ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- **Lezione escape room**: la lezione successiva si sblocca con un codice trovato nei contenuti

## G3 — Storia e mappa

- **Mappa del corso**: le lezioni diventano luoghi o livelli su un'immagine, sbloccati uno dopo l'altro
- **Personaggio guida** che introduce le lezioni e commenta le risposte
- **Scene di racconto** tra una lezione e l'altra (immagine, testo, scelta)

## G4 — Giochi web, anche Godot

Un **blocco «Gioco web»** che esegue nel corso un gioco esportato per il browser e lo fa parlare con SCORM:

- l'autore importa lo zip di un export HTML5 (**Godot**, ma anche Unity WebGL, Construct, Phaser, GDevelop…);
  i file finiscono nel pacchetto e il gioco gira in un riquadro isolato
- il gioco usa una piccola API: `complete()`, `score(0..1)`, `report(id, risposta, corretta)` per
  un'interaction, `save(dati)` / `load()` per riprendere da dove si era rimasti. Poi è il corso a
  decidere cosa mandare all'LMS
- per Godot: un **addon** pronto (singleton `OssBridge` in GDScript, basato su `JavaScriptBridge`) e un
  progetto di esempio da cui partire
- nell'editor: il gioco gira nell'anteprima e il test SCORM integrato mostra le sue chiamate

**Note tecniche su Godot.** Si può fare: Godot 4 esporta per il web (WebAssembly) e da GDScript può
chiamare il JavaScript della pagina, che è tutto ciò che serve al ponte. Punti da curare:

- export **senza thread** (opzione disponibile da Godot 4.3): la versione con i thread richiede
  intestazioni HTTP speciali (cross-origin isolation) che gli LMS non mandano
- **peso**: un gioco Godot 4 occupa almeno ~10 MB compressi; va bene per un LMS, più pesante su mobile
- l'**export HTML** aperto con doppio clic (`file://`) non riesce a caricare il gioco: funziona dentro un
  LMS o su un server web
- **Safari iOS** ha limiti di memoria stretti: giochi piccoli, da provare sul dispositivo

## Non previsto

- **Classifiche tra utenti**: SCORM vede un utente alla volta. Servirebbe un server esterno o un LRS
  (vedi xAPI, [#8](https://github.com/canardu1/open-scorm-studio/issues/8)). Potranno arrivare più avanti, come opzione.
