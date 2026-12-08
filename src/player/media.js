/**
 * Collega un elemento <audio> o <video> al tempo attivo e al completamento.
 * Con requireFull non si può saltare in avanti oltre la parte già vista.
 */
export function trackMediaElement(media, ctx, { requireFull = false } = {}) {
  let furthest = Number(ctx.state().position) || 0;
  let saved = furthest;
  const playing = (value) => ctx.timer?.setMediaPlaying?.(value);
  media.addEventListener('play', () => playing(true));
  media.addEventListener('pause', () => playing(false));
  media.addEventListener('timeupdate', () => {
    if (media.seeking) return;
    // Un salto in avanti produce timeupdate grandi: si conta solo l'avanzamento continuo.
    if (media.currentTime > furthest && media.currentTime - furthest < 2) furthest = media.currentTime;
    ctx.progress?.({ position: furthest, duration: Number(media.duration) || 0 });
    if (furthest - saved >= 5) {
      saved = furthest;
      ctx.update({ position: Math.floor(furthest) });
    }
  });
  if (requireFull) {
    media.addEventListener('seeking', () => {
      if (media.currentTime > furthest + 1) media.currentTime = furthest;
    });
  }
  media.addEventListener('ended', () => {
    playing(false);
    const duration = Number(media.duration) || 0;
    if (!requireFull || !duration || furthest >= duration - 2) ctx.update({ ended: true, position: Math.floor(duration || furthest) });
  });
  media.addEventListener('loadedmetadata', () => {
    ctx.progress?.({ position: furthest, duration: Number(media.duration) || 0 });
    if (furthest > 1 && !ctx.state().ended && furthest < (media.duration || Infinity) - 1) {
      try { media.currentTime = furthest; } catch (_) { /* alcuni browser lo impediscono prima del play */ }
    }
  });
}

/**
 * Ascolta i messaggi di un iframe (YouTube, Vimeo, HTML libero). Il listener si stacca da solo
 * quando l'iframe esce dalla pagina (cambio di lezione).
 */
export function listenToFrame(iframe, handler) {
  const win = iframe.ownerDocument.defaultView;
  const listener = (event) => {
    if (!iframe.isConnected) {
      win.removeEventListener('message', listener);
      return;
    }
    if (event.source !== iframe.contentWindow) return;
    let data = event.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (_) { return; }
    }
    if (data && typeof data === 'object') handler(data);
  };
  win.addEventListener('message', listener);
  return listener;
}
