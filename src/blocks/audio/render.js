import { h } from '../../player/dom.js';
import { trackMediaElement } from '../../player/media.js';

export function render(container, block, ctx) {
  const src = ctx.t(block.src);
  const title = ctx.t(block.title);
  const transcript = ctx.t(block.transcript);
  const audio = h('audio', { controls: true, preload: 'metadata', src: src || null, class: 'oss-audio-player' });
  trackMediaElement(audio, ctx, { requireFull: block.requireFull });
  container.appendChild(
    h('div', { class: 'oss-audio' },
      title ? h('div', { class: 'oss-media-title', text: title }) : null,
      audio,
      block.requireFull ? h('div', { class: 'oss-media-note', text: ctx.ui('listenToEnd') }) : null,
      transcript ? h('details', { class: 'oss-transcript' }, h('summary', { text: ctx.ui('transcript') }), h('div', { html: transcript })) : null)
  );
}
