# Formato del progetto (schema 1)

Un progetto è una cartella con estensione `.scormstudio`. È pensata per essere versionata con git
o sincronizzata (Dropbox, iCloud): ogni lezione è un file e il salvataggio scrive solo ciò che cambia.

```
mio-corso.scormstudio/
  course.json            metadati, lingue, tema, regole SCORM, ordine delle lezioni
  lessons/
    introduzione.json    una lezione per file; il nome è l'id della lezione
    dpi.json
  media/                 immagini, video, audio, sottotitoli (percorsi relativi)
  theme/
    custom.css           CSS personalizzato, opzionale
```

L'ordine delle lezioni sta solo in `course.json` (`lessons`), così riordinare modifica un solo file
e i nomi dei file non cambiano. Il nome del file deriva dal titolo al momento della creazione e
non segue i cambi di titolo.

## course.json

```json
{
  "schemaVersion": 4,
  "id": "corso-sicurezza-base",
  "title": { "it": "Sicurezza sul lavoro", "en": "Workplace safety" },
  "description": { "it": "", "en": "" },
  "languages": ["it", "en"],
  "defaultLanguage": "it",
  "languageSelection": "ask",
  "theme": { "preset": "dark", "font": "avenir", "radius": "rounded", "colors": {}, "logo": "media/logo.png" },
  "scorm": {
    "version": "2004",
    "completion": "all-lessons",
    "scoreSource": "weighted",
    "passThreshold": 70,
    "onFail": "failed",
    "idleMinutes": 5,
    "commitSeconds": 30
  },
  "lessons": ["introduzione", "dpi"]
}
```

| Campo | Valori |
| --- | --- |
| `languageSelection` | `ask`: se l'LMS non indica una lingua del corso, il player mostra il selettore; `default`: usa `defaultLanguage` |
| `scorm.completion` | `all-lessons`, `final-test`, `both` |
| `scorm.scoreSource` | `weighted` (media pesata di tutti i blocchi valutati) oppure `final-test` |
| `scorm.passThreshold` | percentuale 0–100 |
| `scorm.onFail` | `failed` oppure `incomplete` (alcuni LMS bloccano nuovi tentativi dopo failed) |
| `scorm.idleMinutes` | minuti senza interazioni dopo cui il tempo attivo si ferma |
| `scorm.commitSeconds` | ogni quanti secondi il player scrive all'LMS |

`scorm.version` è la versione predefinita: all'export si sceglie comunque 1.2, 2004 o HTML.

## lessons/<id>.json

```json
{
  "schemaVersion": 4,
  "id": "dpi",
  "title": { "it": "DPI e rischi specifici", "en": "PPE and specific risks" },
  "minTimeSeconds": 60,
  "advance": "after-complete",
  "blocks": [
    { "id": "b-dpi-testo", "type": "text", "label": "", "cssClass": "", "html": { "it": "<h2>…</h2>" }, "layout": "standard" }
  ]
}
```

- `id` della lezione: minuscole, cifre e trattini; coincide con il nome del file.
- `advance` (schema 4): per andare avanti. `free` (subito) oppure `after-complete`: le lezioni successive restano bloccate finché questa non è completata (tutti i blocchi e il tempo minimo). Fino allo schema 3 c'era `unlock` sulla lezione da aprire (`after-previous`); la conversione è in `linkLessons()` (`src/core/migrations.js`).
- `minTimeSeconds`: tempo attivo minimo (0 = nessuno).

Ogni blocco ha `id` (stabile: lo stato salvato e le interactions lo usano), `type`, `label`
(etichetta interna, non esportata), `cssClass` e le proprietà del suo tipo, descritte dallo
`schema` in `src/blocks/<tipo>/definition.js`.

## Testi traducibili

Ogni testo traducibile è un oggetto per lingua: `{ "it": "…", "en": "…" }`. Lo sono anche i media
dove ha senso (un'immagine con testo diverso per lingua). Nel player, un testo mancante nella
lingua scelta viene mostrato nella lingua predefinita.

## Versioni dello schema

Ogni file ha `schemaVersion` (attuale: 4; la 2 aggiunge `layout` al Quiz, la 3 i sottotitoli dei video, la 4 sostituisce `unlock` con `advance`). Alla lettura i file vecchi vengono migrati in memoria
(`src/core/migrations.js`) e riscritti al primo salvataggio. Un file con una versione più recente
di quella supportata viene rifiutato con un messaggio che invita ad aggiornare l'app.

## Pacchetto esportato

```
imsmanifest.xml      solo SCORM
player.html, player.css, player.js
theme.css            variabili del tema + CSS personalizzato
course-data.js       window.COURSE_DATA = { ... } (senza le etichette interne)
media/...            solo i file usati dai blocchi
RUNTIME-LICENSE.txt  Output Exception
```
