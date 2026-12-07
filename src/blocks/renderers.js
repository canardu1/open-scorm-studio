/**
 * Registro dei renderer del player: tipo di blocco → funzione render(container, block, ctx).
 * Solo questo file (e i render.js) finisce nel bundle del player insieme alle definizioni.
 */
import { render as text } from './text/render.js';
import { render as image } from './image/render.js';
import { render as quiz } from './quiz/render.js';

export const blockRenderers = { text, image, quiz };
