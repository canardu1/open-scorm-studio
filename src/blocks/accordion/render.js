import { h } from '../../player/dom.js';
import { withOpened } from '../sections.js';

export function render(container, block, ctx) {
  const root = h('div', { class: 'oss-accordion' });
  (block.items || []).forEach((item, index) => {
    const panelId = `${block.id}-panel-${index}`;
    const panel = h('div', { class: 'oss-accordion-panel', id: panelId, role: 'region', hidden: true, html: ctx.t(item.html) });
    const button = h('button', {
      type: 'button',
      class: 'oss-accordion-head',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      'data-item': item.id,
      onclick: () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.hidden = !open;
        if (open) {
          const patch = withOpened(ctx.state(), item.id);
          if (patch) ctx.update(patch);
        }
      }
    }, h('span', { text: ctx.t(item.title) }), h('span', { class: 'oss-accordion-mark', 'aria-hidden': 'true' }));
    root.appendChild(h('div', { class: 'oss-accordion-item' }, button, panel));
  });
  container.appendChild(root);
}
