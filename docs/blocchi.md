# Aggiungere un tipo di blocco

Un tipo di blocco è una cartella in `src/blocks/<tipo>/` con tre moduli. Il core non va toccato:
si registra il modulo nei due registri.

| File | Dove gira | Registro |
| --- | --- | --- |
| `definition.js` | editor, export, motore del player (niente DOM) | `src/blocks/definitions.js` |
| `render.js` | player | `src/blocks/renderers.js` |
| `editor.jsx` | editor | `src/blocks/editors.js` |

## definition.js

```js
export default {
  type: 'callout',
  label: 'Box evidenziato',          // nome nella griglia «Aggiungi blocco»
  description: 'Nota o avvertenza',
  scored: false,                     // true se invia punteggio e interactions
  props: {
    kind: { kind: 'enum', values: ['note', 'tip', 'warning'], default: 'note' },
    html: { kind: 'richtext', translatable: true, default: '' }
  },
  isComplete(block, state) {         // state è lo stato del blocco nel player
    return Boolean(state?.viewed);
  },
  validate(block, { languages, defaultLanguage }) {   // facoltativo
    return [];                       // messaggi di errore
  }
};
```

Tipi di proprietà: `richtext`, `text`, `media`, `enum`, `number` (`min`, `max`), `boolean`, `code`
(codice, mai tradotto), `list` (con `item`: le proprietà di ogni elemento; le liste si possono
annidare, come le risposte dentro le domande della verifica finale). `translatable: true` rende il valore un oggetto
per lingua; `required: true` lo rende obbligatorio nella lingua predefinita.

Dallo schema derivano automaticamente: valori di un blocco nuovo (`createBlock`), testi per i
traduttori (`translatableTexts`), file da copiare nell'export (`mediaPaths`), validazione di base
(`validateBlock`) e, dalla fase 2, il pannello proprietà dell'editor.

### Blocchi valutati

Con `scored: true` servono anche:

- `score(block, state)` → `null` se non ancora risposto, altrimenti
  `{ fraction: 0..1, weight, interaction }`. L'`interaction` ha `id`, `type` (`choice`, `true-false`, …),
  `answers` (id in ordine), `response` e `correctResponse` (id), `result` (`correct`/`incorrect`), `weight`.
  Un blocco con più domande restituisce `interactions` (un elenco) invece di `interaction`.
- `isFinal(block, state)` (facoltativo) → `true` quando l'esito non può più cambiare.
- `isScored(block)` (facoltativo) → `false` se questo blocco, per come è configurato, non conta nel
  punteggio (es. HTML libero senza «conta nel punteggio»).

Il motore aggiunge un'interaction ogni volta che `state.attempts` aumenta.

Un blocco che fa da verifica finale dichiara anche `finalTest: true` e `isPassed(block, state)`.

## render.js

```js
import { h } from '../../player/dom.js';

export function render(container, block, ctx) {
  container.appendChild(h('div', { class: 'oss-callout', html: ctx.t(block.html) }));
}
```

`ctx` offre: `t(valore)` (testo nella lingua corrente), `ui(chiave)` (testi dell'interfaccia),
`state()`, `update(patch)`, `markViewed()`, `lang`, `timer` (per i media:
`timer.setMediaPlaying(true/false)`, `timer.activity()`). Il blocco conta come visto quando è
visibile per metà: lo gestisce il player. Per audio e video c'è `trackMediaElement` in
`src/player/media.js` (tempo attivo, visione completa, niente salti in avanti); per gli iframe
`listenToFrame`.

I testi dell'interfaccia del player (pulsanti, etichette) stanno in `src/player/ui-strings.js`,
in italiano e inglese.

## editor.jsx

```js
export default { component: CalloutEditor, inline: ['kind', 'html'], subtitle: (block) => '…' };
```

Il componente riceve `block` e `ctx`: `text(v)`, `placeholder(v, testo)`, `set(percorso, valore,
{ translatable })`, `addItem(lista)`, `removeItem(lista, i)`, `moveItem(lista, da, a)`,
`appendItems(lista, elementi)`, `child(prefisso)` (contesto per un elemento di una lista),
`importMedia(estensioni, titolo)`, `mediaUrl(percorso)`, `readTextFile(estensioni, titolo)`.
Ogni modifica passa dallo store, quindi si può annullare. Le proprietà non elencate in `inline`
finiscono nel pannello a destra, generato dallo schema. In `src/blocks/shared/` ci sono
`ItemsEditor`, `Segmented` e `MediaPicker`.

## Test

Aggiungi il blocco al corso di esempio o a un test in `test/`: `npm test` lo esporta e lo
apre nel player con l'LMS finto.
