import { h, clear } from '../../player/dom.js';
import { withOpened } from '../sections.js';

export function render(container, block, ctx) {
  const items = block.items || [];
  const root = h('div', { class: 'oss-tabs' });
  const list = h('div', { class: 'oss-tab-list', role: 'tablist' });
  const panel = h('div', { class: 'oss-tab-panel', role: 'tabpanel', tabindex: '0' });
  const buttons = [];
  const select = (index, focus = false) => {
    const item = items[index];
    if (!item) return;
    buttons.forEach((b, i) => {
      b.setAttribute('aria-selected', i === index ? 'true' : 'false');
      b.tabIndex = i === index ? 0 : -1;
    });
    clear(panel).innerHTML = ctx.t(item.html);
    panel.setAttribute('aria-labelledby', buttons[index].id);
    if (focus) buttons[index].focus();
    const patch = withOpened(ctx.state(), item.id);
    if (patch) ctx.update(patch);
  };
  items.forEach((item, index) => {
    const button = h('button', {
      type: 'button',
      role: 'tab',
      id: `${block.id}-tab-${index}`,
      class: 'oss-tab',
      'data-item': item.id,
      onclick: () => select(index),
      onkeydown: (e) => {
        if (e.key === 'ArrowRight') select((index + 1) % items.length, true);
        if (e.key === 'ArrowLeft') select((index - 1 + items.length) % items.length, true);
      }
    }, ctx.t(item.title));
    buttons.push(button);
    list.appendChild(button);
  });
  root.appendChild(list);
  root.appendChild(panel);
  container.appendChild(root);
  select(0);
}
