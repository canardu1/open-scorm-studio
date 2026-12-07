/**
 * Conta il tempo con il corso aperto e il tempo attivo.
 * Il tempo attivo si ferma quando la pagina non è visibile o quando non ci sono
 * interazioni da più di `idleMs`. Un video o un audio in riproduzione vale come
 * interazione continua: chi guarda un video di 20 minuti senza toccare nulla
 * è comunque attivo. Nessuna dipendenza dal DOM: il player chiama i metodi sugli eventi.
 */

export class ActiveTimer {
  constructor({ idleMs = 5 * 60 * 1000, now = () => Date.now(), maxStepMs = 5000 } = {}) {
    this.idleMs = idleMs;
    this.now = now;
    this.maxStepMs = maxStepMs;
    this.visible = true;
    this.mediaPlaying = 0;
    this.lastActivity = now();
    this.lastTick = now();
  }

  activity() {
    this.lastActivity = this.now();
  }

  setVisible(visible) {
    this.tick();
    this.visible = Boolean(visible);
    if (this.visible) this.activity();
  }

  /** Chiamare con true su play e false su pause/ended; gestisce più media insieme. */
  setMediaPlaying(playing) {
    this.tick();
    this.mediaPlaying = Math.max(0, this.mediaPlaying + (playing ? 1 : -1));
    this.activity();
  }

  isActive(at = this.now()) {
    if (!this.visible) return false;
    if (this.mediaPlaying > 0) return true;
    return at - this.lastActivity <= this.idleMs;
  }

  /**
   * Restituisce i secondi trascorsi dall'ultima chiamata: { open, active }.
   * Un intervallo lungo (computer in stop, scheda congelata) conta al massimo maxStepMs.
   */
  tick() {
    const at = this.now();
    const elapsed = Math.min(Math.max(0, at - this.lastTick), this.maxStepMs);
    this.lastTick = at;
    let active = 0;
    if (this.visible) {
      if (this.mediaPlaying > 0) active = elapsed;
      else {
        const idleDeadline = this.lastActivity + this.idleMs;
        const from = at - elapsed;
        active = Math.max(0, Math.min(at, idleDeadline) - from);
      }
    }
    return { open: elapsed / 1000, active: active / 1000 };
  }
}
