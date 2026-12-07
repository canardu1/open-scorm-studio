import { h } from '../../player/dom.js';

export function render(container, block, ctx) {
  container.appendChild(h('div', { class: `oss-text oss-text--${block.layout || 'standard'}`, html: ctx.t(block.html) }));
}
