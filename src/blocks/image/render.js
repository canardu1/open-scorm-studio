import { h } from '../../player/dom.js';

export function render(container, block, ctx) {
  const src = ctx.t(block.src);
  const caption = ctx.t(block.caption);
  container.appendChild(
    h('figure', { class: `oss-image oss-image--${block.width || 'medium'}` },
      src ? h('img', { src, alt: ctx.t(block.alt), loading: 'lazy' }) : null,
      caption ? h('figcaption', { text: caption }) : null)
  );
}
