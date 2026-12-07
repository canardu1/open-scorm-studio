/**
 * Registro dei renderer del player: tipo di blocco → funzione render(container, block, ctx).
 * Solo questo file (e i render.js) finisce nel bundle del player insieme alle definizioni.
 */
import { render as text } from './text/render.js';
import { render as image } from './image/render.js';
import { render as video } from './video/render.js';
import { render as audio } from './audio/render.js';
import { render as callout } from './callout/render.js';
import { render as accordion } from './accordion/render.js';
import { render as tabs } from './tabs/render.js';
import { render as flashcards } from './flashcards/render.js';
import { render as quiz } from './quiz/render.js';
import { render as finalTest } from './final-test/render.js';
import { render as html } from './html/render.js';

export const blockRenderers = { text, image, video, audio, callout, accordion, tabs, flashcards, quiz, 'final-test': finalTest, html };
