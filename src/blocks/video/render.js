import { h } from '../../player/dom.js';
import { trackMediaElement, listenToFrame } from '../../player/media.js';
import { parseVideoUrl, embedUrl } from './definition.js';

function embed(container, block, ctx, parsed) {
  const iframe = h('iframe', {
    src: embedUrl(parsed, { lang: ctx.lang }),
    title: ctx.t(block.title) || 'Video',
    allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media',
    allowfullscreen: true,
    referrerpolicy: 'strict-origin-when-cross-origin'
  });
  const playing = (value) => ctx.timer?.setMediaPlaying?.(value);
  const ended = () => {
    playing(false);
    ctx.update({ ended: true });
  };
  const send = (message) => iframe.contentWindow?.postMessage(typeof message === 'string' ? message : JSON.stringify(message), '*');
  if (parsed.provider === 'youtube') {
    // API di YouTube via postMessage: «listening» attiva gli eventi del player.
    iframe.addEventListener('load', () => {
      send({ event: 'listening', id: block.id, channel: 'widget' });
      send({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: block.id, channel: 'widget' });
    });
    let furthest = 0;
    listenToFrame(iframe, (data) => {
      const info = data.event === 'infoDelivery' ? data.info || {} : {};
      if (info.currentTime > furthest) furthest = info.currentTime;
      if (info.duration || info.currentTime) ctx.progress?.({ position: furthest, duration: Number(info.duration) || 0 });
      const state = data.event === 'onStateChange' ? data.info : data.event === 'infoDelivery' ? data.info?.playerState : undefined;
      if (state === 1) playing(true);
      else if (state === 2) playing(false);
      else if (state === 0) ended();
    });
  } else {
    // API di Vimeo via postMessage: al «ready» ci si iscrive agli eventi.
    listenToFrame(iframe, (data) => {
      // timeupdate (API attuale) e playProgress (vecchia) danno secondi e durata.
      if (data.event === 'ready') for (const value of ['play', 'pause', 'ended', 'timeupdate', 'playProgress']) send({ method: 'addEventListener', value });
      else if ((data.event === 'timeupdate' || data.event === 'playProgress') && data.data) ctx.progress?.({ position: Number(data.data.seconds) || 0, duration: Number(data.data.duration) || 0 });
      else if (data.event === 'play') playing(true);
      else if (data.event === 'pause') playing(false);
      else if (data.event === 'ended' || data.event === 'finish') ended();
    });
  }
  container.appendChild(h('div', { class: 'oss-video-frame' }, iframe));
}

export function render(container, block, ctx) {
  const root = h('div', { class: 'oss-video' });
  const title = ctx.t(block.title);
  if (title) root.appendChild(h('div', { class: 'oss-media-title', text: title }));
  if (block.source === 'file') {
    const video = h('video', { controls: true, playsinline: true, preload: 'metadata', src: ctx.t(block.src) || null, poster: block.poster || null });
    // Una traccia per ogni lingua che ha i sottotitoli; attiva quella della lingua del corso.
    for (const [lang, file] of Object.entries(block.captions || {})) {
      if (!file) continue;
      video.appendChild(h('track', { kind: 'subtitles', src: file, srclang: lang, label: ctx.languageName ? ctx.languageName(lang) : lang.toUpperCase(), default: lang === ctx.lang }));
    }
    trackMediaElement(video, ctx, { requireFull: block.requireFull });
    root.appendChild(h('div', { class: 'oss-video-frame' }, video));
  } else {
    const parsed = parseVideoUrl(ctx.t(block.url));
    if (parsed) embed(root, block, ctx, parsed);
    else root.appendChild(h('div', { class: 'oss-media-note', text: ctx.ui('videoMissing') }));
  }
  if (block.requireFull) root.appendChild(h('div', { class: 'oss-media-note', text: ctx.ui('watchToEnd') }));
  container.appendChild(root);
}
