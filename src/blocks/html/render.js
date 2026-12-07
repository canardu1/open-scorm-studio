import { h } from '../../player/dom.js';
import { listenToFrame } from '../../player/media.js';

const API = `<script>
(function () {
  var send = function (message) { message.rq = 'html'; parent.postMessage(message, '*'); };
  window.OSS = {
    lang: document.documentElement.lang,
    complete: function () { send({ type: 'complete' }); },
    score: function (fraction) { send({ type: 'score', value: Number(fraction) }); }
  };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (type) {
    document.addEventListener(type, function () { send({ type: 'activity' }); }, { passive: true, capture: true });
  });
})();
<\/script>`;

/** Documento dell'iframe: API, CSS e HTML dell'autore, poi il suo JavaScript. */
export function frameDocument(block, lang) {
  const safe = (code, tag) => String(code || '').replace(new RegExp('</' + tag, 'gi'), '<\\/' + tag);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;font-family:system-ui,sans-serif}${safe(block.css, 'style')}</style>${API}</head>
<body>${block.html || ''}<script>${safe(block.js, 'script')}<\/script></body></html>`;
}

export function render(container, block, ctx) {
  const iframe = h('iframe', {
    class: 'oss-html-frame',
    title: block.label || 'HTML',
    sandbox: 'allow-scripts allow-forms allow-popups allow-modals',
    style: `height:${Math.max(80, block.height || 360)}px`,
    srcdoc: frameDocument(block, ctx.lang)
  });
  listenToFrame(iframe, (data) => {
    if (data.rq !== 'html') return;
    if (data.type === 'activity') ctx.timer?.activity?.();
    else if (data.type === 'complete') {
      if (!ctx.state().completed) ctx.update({ completed: true });
    } else if (data.type === 'score' && Number.isFinite(data.value)) {
      const state = ctx.state();
      const fraction = Math.max(0, Math.min(1, data.value));
      ctx.update(block.graded ? { completed: true, fraction, attempts: (state.attempts || 0) + 1 } : { completed: true });
    }
  });
  container.appendChild(h('div', { class: 'oss-html' }, iframe));
}
