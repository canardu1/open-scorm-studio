# Open SCORM Studio

[English](README.md) · **Italiano**

Editor desktop open source (GPLv3) per creare corsi SCORM a blocchi, nativo per Mac.
Un'alternativa gratuita ad Articulate Rise: niente abbonamento, niente account, niente cloud obbligatorio.

[![Open SCORM Studio in 30 secondi](docs/media/open-scorm-studio-promo.gif)](docs/media/open-scorm-studio-promo.mp4)

**[▶ Guarda il video di 30 secondi, con l'audio](docs/media/open-scorm-studio-promo.mp4)** (in inglese)

> Stato: **1.0 pronta**; manca la checklist manuale sugli LMS
> ([roadmap](docs/roadmap.md)). Guida per chi crea i corsi: [docs/guida.md](docs/guida.md).

## Scaricare

L'app per macOS (Apple Silicon e Intel) e i corsi di esempio sono nella pagina
[Releases](https://github.com/canardu1/open-scorm-studio/releases). L'app non è firmata da Apple: al primo
avvio va confermata in *Impostazioni di Sistema → Privacy e sicurezza → Apri comunque* ([guida](docs/guida.md)). Idee e voti nelle
[issue della roadmap](https://github.com/canardu1/open-scorm-studio/issues?q=label%3Aroadmap) (vota con 👍).

## Cosa fa già

- Editor a blocchi: lezioni trascinabili, testo ricco direttamente nella card, «/» per aggiungere un blocco,
  annulla/ripristina su tutto, salvataggio automatico, anteprima desktop e mobile con il player vero
- Formato del progetto a cartella JSON, leggibile e versionabile con git
- Undici blocchi: Testo, Immagine, Video (MP4, Vimeo, YouTube), Audio con trascrizione, Box evidenziato,
  Accordion, Tab, Flashcard, Quiz (singola, multipla, vero/falso), Verifica finale, HTML libero
- Verifica finale con estrazione casuale, soglia, tentativi, ripetizione delle sole domande sbagliate
  e import delle domande da CSV
- Più lingue in un solo pacchetto, con scelta della lingua e cambio senza perdere i progressi
- Scheda Traduzioni con le lingue affiancate, testi da tradurre segnalati, CSV per i traduttori, sottotitoli per lingua
- Scheda Design: temi, colori, font incorporati, logo, CSS del corso e dei singoli blocchi
- Export SCORM 1.2, SCORM 2004 (4a edizione) e HTML (progressi salvati nel browser, funziona offline)
- Test SCORM integrato nell'app, con le chiamate all'LMS in tempo reale
- Controllo di cosa va all'LMS: completamento, punteggio pesato, soglia, failed oppure incomplete, `cmi.interactions`
- Tempo attivo e tempo minimo per lezione; lezioni in sequenza (si va avanti solo dopo aver completato
  quella corrente), con il pulsante «Lezione successiva» che mostra cosa manca: tempo, attività, video da finire
- Stato compresso che resta nei 4.096 caratteri di SCORM 1.2
- LMS finto per i test, che registra e controlla ogni chiamata

## Roadmap

Previsto per le prossime versioni. Non ci sono ancora date: l'ordine segue i voti, quindi metti un 👍
alle [issue](https://github.com/canardu1/open-scorm-studio/issues?q=label%3Aroadmap) delle funzioni che ti servono di più.
Le idee nuove si propongono aprendo una issue.

- [ ] Versioni per Windows e Linux ([#1](https://github.com/canardu1/open-scorm-studio/issues/1))
- [ ] Sottotitoli generati in automatico, in locale con Whisper ([#2](https://github.com/canardu1/open-scorm-studio/issues/2))
- [ ] Modelli di corso e di lezione, blocchi salvati ([#3](https://github.com/canardu1/open-scorm-studio/issues/3))
- [ ] Import di domande da GIFT ed Excel; bozze di lezione da PDF e PowerPoint ([#4](https://github.com/canardu1/open-scorm-studio/issues/4))
- [ ] Nuovi blocchi interattivi: punti cliccabili sulle immagini, trascina e rilascia, scenari a scelte ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- [ ] Blocco Scena: posizionamento libero, stati, trigger semplici e animazioni di entrata ([#6](https://github.com/canardu1/open-scorm-studio/issues/6))
- [ ] Report di accessibilità prima dell'export ([#7](https://github.com/canardu1/open-scorm-studio/issues/7))
- [ ] Export xAPI e cmi5 ([#8](https://github.com/canardu1/open-scorm-studio/issues/8))
- [ ] Assistente AI opzionale (domande, traduzioni, bozze da un video) ([#9](https://github.com/canardu1/open-scorm-studio/issues/9))
- [ ] Video a 360° ([#10](https://github.com/canardu1/open-scorm-studio/issues/10))
- [ ] Video con domande a checkpoint casuali ([#11](https://github.com/canardu1/open-scorm-studio/issues/11))

### Gamification

Elementi di gioco, in quattro fasi. Tutto funziona dentro un normale pacchetto SCORM, senza server.
Dettagli e note tecniche: [docs/gamification.it.md](docs/gamification.it.md).

- [ ] **Punti, badge, livelli**: punti per blocchi e risposte, badge con regole semplici (anche come obiettivi SCORM 2004), livelli con barra di avanzamento, riepilogo a fine corso
- [ ] **Meccaniche nei blocchi**: quiz a tempo e vite nella verifica finale, quiz show, memory, cruciverba, crucipuzzle, impiccato, scenari a scelte con punteggio, lezioni «escape room»
- [ ] **Storia e mappa**: mappa del corso con le lezioni come livelli, personaggio guida, scene di racconto tra le lezioni
- [ ] **Giochi web, anche Godot**: un blocco che esegue un gioco HTML5 (Godot, Unity, Construct, Phaser…) e gli fa comunicare all'LMS completamento, punteggio e risposte, con un addon pronto per Godot

Per ora non previste: classifiche tra utenti (SCORM vede un utente alla volta; servirebbe un server o xAPI).

## Per sviluppatori

Serve Node.js 22.12 o successivo.

```sh
npm install
npm start                # crea editor e player e apre l'app
npm test                 # crea il player e lancia tutti i test (compreso il player in un browser simulato)
npm run export:example   # esporta il corso di esempio in out/ (SCORM 1.2, 2004, HTML)
npm run test:ui          # apre l'app vera, la usa con uno script e controlla i file salvati
npm run dist:mac         # crea l'app per macOS in dist/ (vedi docs/rilascio.md)
```

| Cartella | Contenuto |
| --- | --- |
| `src/app/` | processo principale Electron: finestre, menu, protocollo `rq://`, IPC |
| `src/editor/` | interfaccia dell'editor (Preact, TipTap) e modello con annulla/ripristina |
| `src/core/` | formato del progetto, validazione, migrazioni, lettura e salvataggio |
| `src/blocks/` | un modulo per tipo di blocco e i due registri ([docs/blocchi.md](docs/blocchi.md)) |
| `src/player/` | player del pacchetto: motore, client SCORM, stato, tempo attivo, interfaccia |
| `src/export/` | manifest, ZIP, creazione del pacchetto |
| `src/fake-lms/` | LMS finto SCORM 1.2 e 2004 |
| `src/shared/` | lingue e temi, condivisi da editor e player |
| `examples/` | corsi di esempio it/en: `sicurezza-base` e `catalogo-completo` (tutti i blocchi) |
| `docs/` | documento di sviluppo, roadmap, formato, decisioni, mockup |

Documenti: [sviluppo-v1.md](docs/sviluppo-v1.md) · [roadmap.md](docs/roadmap.md) ·
[formato-progetto.md](docs/formato-progetto.md) · [blocchi.md](docs/blocchi.md) · [decisioni.md](docs/decisioni.md)

## Autore

Open SCORM Studio è realizzato da **Carlo Anardu** di [Atlas Tech](https://www.atlastech.it/),
che sviluppa piattaforme, plugin Moodle e progetti di e-learning.
Ti serve aiuto con un corso SCORM, una piattaforma Moodle o un plugin su misura?
[Contattami](https://www.atlastech.it/sviluppo-plugin-moodle.html).

## Licenza

L'editor è distribuito con licenza [GPLv3](LICENSE). Il player e i file generati hanno
un'[eccezione di licenza](LICENSE-output-exception): i corsi esportati restano dell'autore e si
possono distribuire con qualsiasi licenza.
