# Aggiungere un tipo di blocco

Un tipo di blocco è una cartella in `src/blocks/<tipo>/` con tre moduli. Il core non va toccato:
si registra il modulo nei due registri.

| File | Dove gira | Registro |
| --- | --- | --- |
| `definition.js` | editor, export, motore del player (niente DOM) | `src/blocks/definitions.js` |
| `render.js` | player | `src/blocks/renderers.js` |
| `editor.js` | editor (dalla fase 2) | registro dell'editor |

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

Tipi di proprietà: `richtext`, `text`, `media`, `enum`, `number` (`min`, `max`), `boolean`,
`list` (con `item`: le proprietà di ogni elemento). `translatable: true` rende il valore un oggetto
per lingua; `required: true` lo rende obbligatorio nella lingua predefinita.

Dallo schema derivano automaticamente: valori di un blocco nuovo (`createBlock`), testi per i
traduttori (`translatableTexts`), file da copiare nell'export (`mediaPaths`), validazione di base
(`validateBlock`) e, dalla fase 2, il pannello proprietà dell'editor.

### Blocchi valutati

Con `scored: true` servono anche:

- `score(block, state)` → `null` se non ancora risposto, altrimenti
  `{ fraction: 0..1, weight, interaction }`. L'`interaction` ha `id`, `type` (`choice`, `true-false`, …),
  `answers` (id in ordine), `response` e `correctResponse` (id), `result` (`correct`/`incorrect`), `weight`.
- `isFinal(block, state)` (facoltativo) → `true` quando l'esito non può più cambiare.

Il motore aggiunge un'interaction ogni volta che `state.attempts` aumenta.

Un blocco che fa da verifica finale dichiara anche `finalTest: true` e `isPassed(block, state)`.

## render.js

```js
import { h } from '../../player/dom.js';

export function render(container, block, ctx) {
  container.appendChild(h('div', { class: 'rq-callout', html: ctx.t(block.html) }));
}
```

`ctx` offre: `t(valore)` (testo nella lingua corrente), `ui(chiave)` (testi dell'interfaccia),
`state()`, `update(patch)`, `markViewed()`, `lang`, `timer` (per i media:
`timer.setMediaPlaying(true/false)`). Il blocco conta come visto quando è visibile per metà:
lo gestisce il player.

## Test

Aggiungi il blocco al corso di esempio o a un test in `test/`: `npm test` lo esporta e lo
apre nel player con l'LMS finto.
