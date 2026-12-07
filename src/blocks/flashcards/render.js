import { h } from '../../player/dom.js';
import { withOpened } from '../sections.js';

export function render(container, block, ctx) {
  const grid = h('div', { class: 'rq-flashcards' });
  for (const card of block.cards || []) {
    const button = h('button', {
      type: 'button',
      class: 'rq-flashcard',
      'aria-pressed': 'false',
      'data-item': card.id,
      onclick: () => {
        const flipped = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', flipped ? 'true' : 'false');
        button.classList.toggle('is-flipped', flipped);
        if (flipped) {
          const patch = withOpened(ctx.state(), card.id);
          if (patch) ctx.update(patch);
        }
      }
    },
      h('span', { class: 'rq-flashcard-inner' },
        h('span', { class: 'rq-flashcard-face rq-flashcard-front' },
          h('span', { class: 'rq-flashcard-text', text: ctx.t(card.front) }),
          h('span', { class: 'rq-flashcard-hint', text: ctx.ui('flipHint') })),
        h('span', { class: 'rq-flashcard-face rq-flashcard-back', html: ctx.t(card.back) })));
    grid.appendChild(button);
  }
  container.appendChild(grid);
}
