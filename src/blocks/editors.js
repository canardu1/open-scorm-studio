/**
 * Registro degli editor dei blocchi: tipo → { component, inline, subtitle }.
 * `inline` elenca le proprietà modificate dentro la card: il pannello proprietà mostra le altre.
 */
import text from './text/editor.jsx';
import image from './image/editor.jsx';
import video from './video/editor.jsx';
import audio from './audio/editor.jsx';
import callout from './callout/editor.jsx';
import accordion from './accordion/editor.jsx';
import tabs from './tabs/editor.jsx';
import flashcards from './flashcards/editor.jsx';
import quiz from './quiz/editor.jsx';
import finalTest from './final-test/editor.jsx';
import html from './html/editor.jsx';

export const blockEditors = { text, image, video, audio, callout, accordion, tabs, flashcards, quiz, 'final-test': finalTest, html };

/** Tipi previsti ma non ancora disponibili: compaiono spenti nella griglia «Aggiungi blocco». */
export const upcomingBlocks = [];
