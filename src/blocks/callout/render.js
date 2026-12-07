import { h } from '../../player/dom.js';

const ICONS = { note: 'i', tip: '✓', warning: '!' };

export function render(container, block, ctx) {
  const kind = ICONS[block.kind] ? block.kind : 'note';
  const title = ctx.t(block.title);
  container.classList.add(`oss-block--callout-${kind}`);
  container.appendChild(
    h('aside', { class: `oss-callout oss-callout--${kind}`, role: kind === 'warning' ? 'alert' : 'note' },
      h('span', { class: 'oss-callout-icon', 'aria-hidden': 'true', text: ICONS[kind] }),
      h('div', { class: 'oss-callout-body' },
        h('div', { class: 'oss-callout-kind', text: ctx.ui('callout_' + kind) }),
        title ? h('strong', { class: 'oss-callout-title', text: title }) : null,
        h('div', { class: 'oss-callout-text', html: ctx.t(block.html) })))
  );
}
