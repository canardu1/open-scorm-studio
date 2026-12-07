/**
 * Registro degli editor dei blocchi: tipo → { component, inline, subtitle }.
 * `inline` elenca le proprietà modificate dentro la card: il pannello proprietà mostra le altre.
 */
import text from './text/editor.jsx';
import image from './image/editor.jsx';
import quiz from './quiz/editor.jsx';

export const blockEditors = { text, image, quiz };

/** Tipi previsti dalla v1 ma non ancora disponibili: compaiono spenti nella griglia «Aggiungi blocco». */
export const upcomingBlocks = [
  { type: 'video', label: 'Video', description: 'MP4, Vimeo o YouTube' },
  { type: 'audio', label: 'Audio', description: 'Con trascrizione' },
  { type: 'callout', label: 'Box evidenziato', description: 'Nota o avvertenza' },
  { type: 'accordion', label: 'Accordion', description: 'Sezioni espandibili' },
  { type: 'tabs', label: 'Tab', description: 'Contenuti a schede' },
  { type: 'flashcards', label: 'Flashcard', description: 'Fronte e retro' },
  { type: 'final-test', label: 'Verifica finale', description: 'Con soglia di superamento' },
  { type: 'html', label: 'HTML libero', description: 'Codice isolato' }
];
