# RQ Studio

Editor desktop open source (GPLv3) per creare corsi SCORM a blocchi, nativo per Mac.
Un'alternativa gratuita ad Articulate Rise: niente abbonamento, niente account, niente cloud obbligatorio.

> Stato: **fase 1 di 5 completata** (formato del progetto, registro dei blocchi, player, runtime
> SCORM, export). L'editor grafico arriva nella fase 2. Vedi [docs/roadmap.md](docs/roadmap.md).

## Cosa fa già

- Formato del progetto a cartella JSON, leggibile e versionabile con git
- Blocchi Testo, Immagine e Quiz (risposta singola, multipla, vero/falso)
- Più lingue in un solo pacchetto, con scelta della lingua e cambio senza perdere i progressi
- Export SCORM 1.2, SCORM 2004 (4a edizione) e HTML
- Controllo di cosa va all'LMS: completamento, punteggio pesato, soglia, failed oppure incomplete, `cmi.interactions`
- Tempo attivo e tempo minimo per lezione
- Stato compresso che resta nei 4.096 caratteri di SCORM 1.2
- LMS finto per i test, che registra e controlla ogni chiamata

## Per sviluppatori

Serve Node.js 22.12 o successivo.

```sh
npm install
npm test                 # crea il player e lancia tutti i test (compreso il player in un browser simulato)
npm run export:example   # esporta il corso di esempio in out/ (SCORM 1.2, 2004, HTML)
```

| Cartella | Contenuto |
| --- | --- |
| `src/core/` | formato del progetto, validazione, migrazioni, lettura e salvataggio |
| `src/blocks/` | un modulo per tipo di blocco e i due registri ([docs/blocchi.md](docs/blocchi.md)) |
| `src/player/` | player del pacchetto: motore, client SCORM, stato, tempo attivo, interfaccia |
| `src/export/` | manifest, ZIP, creazione del pacchetto |
| `src/fake-lms/` | LMS finto SCORM 1.2 e 2004 |
| `src/shared/` | lingue e temi, condivisi da editor e player |
| `examples/` | corso di esempio it/en |
| `docs/` | documento di sviluppo, roadmap, formato, decisioni, mockup |

Documenti: [sviluppo-v1.md](docs/sviluppo-v1.md) · [roadmap.md](docs/roadmap.md) ·
[formato-progetto.md](docs/formato-progetto.md) · [blocchi.md](docs/blocchi.md) · [decisioni.md](docs/decisioni.md)

## Licenza

L'editor è distribuito con licenza [GPLv3](LICENSE). Il player e i file generati hanno
un'[eccezione di licenza](LICENSE-output-exception): i corsi esportati restano dell'autore e si
possono distribuire con qualsiasi licenza.
