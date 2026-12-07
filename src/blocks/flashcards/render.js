import { h } from '../../player/dom.js';
import { withOpened } from '../sections.js';

export function render(container, block, ctx) {
  const grid = h('div', { class: 'oss-flashcards' });
  for (const card of block.cards || []) {
    const button = h('button', {
      type: 'button',
      class: 'oss-flashcard',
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
      h('span', { class: 'oss-flashcard-inner' },
        h('span', { class: 'oss-flashcard-face oss-flashcard-front' },
          h('span', { class: 'oss-flashcard-text', text: ctx.t(card.front) }),
          h('span', { class: 'oss-flashcard-hint', text: ctx.ui('flipHint') })),
        h('span', { class: 'oss-flashcard-face oss-flashcard-back', html: ctx.t(card.back) })));
    grid.appendChild(button);
  }
  container.appendChild(grid);
}
