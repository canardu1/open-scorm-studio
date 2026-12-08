/**
 * Interfaccia del player: intestazione, elenco lezioni, lezione corrente, blocchi.
 * Il motore (CourseRuntime) decide cosa è completato; qui si disegna e si
 * trasformano gli eventi del browser in chiamate al motore.
 */

import { h, clear } from './dom.js';
import { t } from '../shared/i18n.js';
import { uiStrings, languageName, formatDuration } from './ui-strings.js';
import { ActiveTimer } from './active-timer.js';

export function mountPlayer({ root, runtime, renderers, win = window, noLms = false, localSave = null }) {
  const course = runtime.course;
  const doc = root.ownerDocument;
  const timer = new ActiveTimer({ idleMs: (course.scorm.idleMinutes || 5) * 60 * 1000 });
  let observer = null;
  let ui = uiStrings(runtime.language);
  const tr = (value) => t(value, runtime.language, course.defaultLanguage);

  const els = {};
  root.className = 'oss-app';
  clear(root);
  root.appendChild(
    h('header', { class: 'oss-header' },
      course.logo ? h('img', { class: 'oss-logo', src: course.logo, alt: '' }) : null,
      els.courseTitle = h('div', { class: 'oss-course-title' }),
      els.progress = h('div', { class: 'oss-progress' }),
      els.lang = course.languages.length > 1 ? h('select', { class: 'oss-lang', 'aria-label': 'Language' }) : null)
  );
  root.appendChild(
    h('div', { class: 'oss-layout' },
      els.nav = h('nav', { class: 'oss-nav' }),
      els.stage = h('main', { class: 'oss-stage', tabindex: '-1' }))
  );
  if (noLms) root.appendChild(els.noLms = h('div', { class: 'oss-banner' }));
  if (localSave) {
    root.appendChild(els.local = h('div', { class: 'oss-banner oss-banner--local' }, [
      els.localText = h('span', {}),
      els.localReset = h('button', { type: 'button', class: 'oss-link-button' })
    ]));
    els.localReset.addEventListener('click', () => {
      if (win.confirm(ui('localResetConfirm'))) localSave();
    });
  }

  if (els.lang) {
    for (const code of course.languages) els.lang.appendChild(h('option', { value: code, text: languageName(code) }));
    els.lang.addEventListener('change', () => runtime.setLanguage(els.lang.value));
  }

  function renderHeader() {
    const st = runtime.status();
    els.courseTitle.textContent = tr(course.title);
    doc.title = tr(course.title);
    const pct = Math.round((100 * st.lessonsDone) / Math.max(1, st.lessonsTotal));
    clear(els.progress).appendChild(
      h('div', { class: 'oss-progress-label' }, `${ui('progress')} ${pct}%`,
        st.score !== null && runtime.hasAnyAnswer() ? h('span', { class: 'oss-score', text: ' · ' + ui('score', { score: st.score }) }) : null)
    );
    els.progress.appendChild(h('div', { class: 'oss-progress-track' }, h('div', { class: 'oss-progress-bar', style: `width:${pct}%` })));
    if (els.lang) els.lang.value = runtime.language;
    if (els.noLms) els.noLms.textContent = ui('noLms');
    if (els.local) {
      els.localText.textContent = ui('localSaved') + ' ';
      els.localReset.textContent = ui('localReset');
    }
  }

  function renderNav() {
    clear(els.nav);
    els.nav.appendChild(h('div', { class: 'oss-kicker', text: ui('lessons') }));
    const list = h('ol', { class: 'oss-lesson-list' });
    course.lessons.forEach((lesson, index) => {
      const locked = runtime.isLocked(lesson.id);
      const progress = runtime.lessonProgress(lesson.id);
      const current = runtime.state.current === lesson.id;
      const stateLabel = locked ? ui('locked') : progress.complete ? ui('completed') : `${progress.blocksDone}/${progress.blocksTotal}`;
      list.appendChild(h('li', {},
        h('button', {
          type: 'button',
          class: ['oss-lesson-item', current && 'is-current', locked && 'is-locked', progress.complete && 'is-done'].filter(Boolean).join(' '),
          disabled: locked,
          'aria-current': current ? 'step' : null,
          onclick: () => go(lesson.id)
        },
          h('span', { class: 'oss-lesson-number', text: String(index + 1).padStart(2, '0') }),
          h('span', { class: 'oss-lesson-text' },
            h('span', { class: 'oss-lesson-title', text: tr(lesson.title) }),
            h('span', { class: 'oss-lesson-state', text: stateLabel })))));
    });
    els.nav.appendChild(list);
  }

  function blockContext(block) {
    return {
      lang: runtime.language,
      t: tr,
      ui: (key, vars) => ui(key, vars),
      state: () => runtime.blockState(block.id),
      update: (patch) => runtime.updateBlock(block.id, patch),
      markViewed: () => runtime.markViewed(block.id),
      /** Audio e video: posizione e durata, per il pulsante «Lezione successiva». Non si salva. */
      progress: ({ position, duration }) => { mediaProgress[block.id] = { position, duration }; },
      languageName,
      timer
    };
  }

  let announced = {};
  let mediaProgress = {};

  /**
   * Se a una lezione mancano solo audio o video da finire: che cosa manca e quanto.
   * { kind: 'video' | 'audio', remaining: secondi o null se la durata non è nota, fraction }
   */
  function missingMedia(lesson) {
    const missing = lesson.blocks.filter((b) => !runtime.isBlockComplete(b));
    if (!missing.length || !missing.every((b) => (b.type === 'video' || b.type === 'audio') && b.requireFull)) return null;
    let remaining = 0;
    let known = true;
    let partial = 0;
    for (const b of missing) {
      const live = mediaProgress[b.id];
      if (!live || !live.duration) { known = false; continue; }
      remaining += Math.max(0, live.duration - live.position);
      partial += Math.min(1, live.position / live.duration);
    }
    const done = lesson.blocks.length - missing.length;
    return {
      kind: missing.some((b) => b.type === 'video') ? 'video' : 'audio',
      remaining: known ? remaining : null,
      fraction: lesson.blocks.length ? (done + partial) / lesson.blocks.length : 1
    };
  }

  function renderLesson() {
    if (observer) observer.disconnect();
    const lessonId = runtime.state.current;
    const index = course.lessons.findIndex((l) => l.id === lessonId);
    const lesson = course.lessons[index];
    clear(els.stage);
    if (!lesson) return;

    els.stage.appendChild(h('div', { class: 'oss-kicker', text: `${ui('lesson')} ${String(index + 1).padStart(2, '0')}` }));
    els.stage.appendChild(h('h1', { class: 'oss-lesson-heading', text: tr(lesson.title) }));
    // Il conto alla rovescia si aggiorna ogni secondo: non è una regione live, altrimenti i lettori di
    // schermo lo ripeterebbero di continuo. Gli annunci utili passano da els.announce.
    els.time = null;
    els.announce = h('div', { class: 'oss-sr-only', role: 'status' });
    els.stage.appendChild(els.announce);
    announced = { lesson: lessonId };
    mediaProgress = {};
    if (lesson.minTimeSeconds) {
      els.timeText = h('span', { class: 'oss-time-text' });
      els.timeFill = h('span', { class: 'oss-time-fill' });
      els.time = h('div', { class: 'oss-time' }, els.timeText, h('span', { class: 'oss-time-track', 'aria-hidden': 'true' }, els.timeFill));
      els.stage.appendChild(els.time);
    }

    const blocks = h('div', { class: 'oss-blocks' });
    els.stage.appendChild(blocks);
    observer = typeof win.IntersectionObserver === 'function'
      ? new win.IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              runtime.markViewed(entry.target.dataset.blockId);
              observer.unobserve(entry.target);
            }
          }
        }, { threshold: 0.5 })
      : null;

    for (const block of lesson.blocks) {
      const render = renderers[block.type];
      const wrapper = h('section', {
        class: ['oss-block', `oss-block--${block.type}`, block.cssClass].filter(Boolean).join(' '),
        'data-block-id': block.id
      });
      blocks.appendChild(wrapper);
      if (render) render(wrapper, block, blockContext(block));
      if (observer) observer.observe(wrapper);
      else runtime.markViewed(block.id);
    }

    const nav = h('div', { class: 'oss-lesson-nav' });
    const prev = course.lessons[index - 1];
    const next = course.lessons[index + 1];
    if (prev) nav.appendChild(h('button', { type: 'button', class: 'oss-button', onclick: () => go(prev.id) }, ui('prev')));
    if (next) {
      els.nextFill = h('span', { class: 'oss-next-fill', 'aria-hidden': 'true' });
      els.nextLabel = h('span', { class: 'oss-next-label' }, ui('next'));
      els.next = h('button', { type: 'button', class: 'oss-button oss-button--primary oss-next', onclick: () => go(next.id) }, els.nextFill, els.nextLabel);
      nav.appendChild(els.next);
    } else {
      els.next = null;
      els.summary = h('div', { class: 'oss-summary' });
      nav.appendChild(els.summary);
    }
    els.stage.appendChild(nav);
    updateLive();
  }

  /** Parti che cambiano spesso (tempo, pulsante avanti, riepilogo) senza ridisegnare i blocchi. */
  function updateLive() {
    const lessonId = runtime.state.current;
    if (!lessonId) return;
    const progress = runtime.lessonProgress(lessonId);
    const timeFraction = progress.minTimeSeconds ? Math.min(1, progress.activeSeconds / progress.minTimeSeconds) : 1;
    if (els.time) {
      els.timeText.textContent = progress.timeOk ? ui('minTimeDone') : ui('minTime', { time: formatDuration(progress.remainingSeconds) });
      els.timeFill.style.width = (timeFraction * 100).toFixed(1) + '%';
      els.time.classList.toggle('is-done', progress.timeOk);
    }
    const index = course.lessons.findIndex((l) => l.id === lessonId);
    const next = course.lessons[index + 1];
    if (els.next && next) {
      // Il pulsante spiega perché non si può ancora proseguire e si riempie man mano.
      const locked = runtime.isLocked(next.id);
      const media = locked && !progress.blocksComplete ? missingMedia(course.lessons[index]) : null;
      const blocksFraction = media ? media.fraction : progress.blocksTotal ? progress.blocksDone / progress.blocksTotal : 1;
      const counts = { done: progress.blocksDone, total: progress.blocksTotal, time: formatDuration(progress.remainingSeconds) };
      let label = ui('next');
      if (locked && !progress.timeOk && !progress.blocksComplete) label = ui('nextBoth', counts);
      else if (locked && !progress.timeOk) label = ui('nextIn', counts);
      else if (locked && !progress.blocksComplete) label = ui('nextBlocks', counts);
      // Manca solo un video o un audio da finire: lo dice, con il tempo rimasto se si conosce.
      if (media) {
        const key = media.kind === 'video' ? 'nextVideo' : 'nextAudio';
        const left = media.remaining === null ? 0 : Math.max(media.remaining, progress.timeOk ? 0 : progress.remainingSeconds);
        label = media.remaining === null ? ui(key) : ui(key + 'Left', { time: formatDuration(left) });
      }
      els.next.disabled = locked;
      els.next.classList.toggle('is-waiting', locked);
      if (els.nextLabel.textContent !== label) els.nextLabel.textContent = label;
      els.nextFill.style.width = locked ? (Math.min(timeFraction, blocksFraction) * 100).toFixed(1) + '%' : '100%';
    }
    if (els.announce && announced.lesson === lessonId) {
      // Annunci per i lettori di schermo: solo all'inizio, al tempo raggiunto e quando si può proseguire.
      const nextLocked = next ? runtime.isLocked(next.id) : false;
      let message = null;
      if (!announced.start && progress.minTimeSeconds && !progress.timeOk) {
        announced.start = true;
        message = ui('minTimeStart', { time: formatDuration(progress.remainingSeconds) });
      } else if (!announced.time && progress.minTimeSeconds && progress.timeOk && announced.start) {
        announced.time = true;
        message = ui('minTimeDone');
      }
      if (next && !nextLocked && announced.wasLocked && !announced.ready) {
        announced.ready = true;
        message = ui('nextReady');
      }
      if (nextLocked) announced.wasLocked = true;
      if (message) els.announce.textContent = message;
    }
    if (els.summary) {
      const st = runtime.status();
      clear(els.summary);
      if (st.completed) els.summary.appendChild(h('strong', { text: ui('courseCompleted') }));
      if (st.passed !== null) els.summary.appendChild(h('span', { class: st.passed ? 'is-passed' : 'is-failed', text: ` ${ui(st.passed ? 'passed' : 'failed')} · ${ui('score', { score: st.score })}` }));
    }
  }

  function go(lessonId) {
    if (!runtime.setCurrentLesson(lessonId)) return;
    renderAll();
    els.stage.focus?.();
    if (typeof win.scrollTo === 'function') {
      try { win.scrollTo(0, 0); } catch (_) { /* jsdom */ }
    }
  }

  function renderAll() {
    ui = uiStrings(runtime.language);
    doc.documentElement.lang = runtime.language;
    renderHeader();
    renderNav();
    renderLesson();
  }

  function showLanguageChoice() {
    const overlay = h('div', { class: 'oss-overlay', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'oss-dialog' },
        h('h2', { text: ui('chooseLanguage') }),
        h('div', { class: 'oss-lang-choices' },
          course.languages.map((code) => h('button', {
            type: 'button',
            class: 'oss-button',
            'data-lang': code,
            onclick: () => {
              overlay.remove();
              runtime.setLanguage(code);
            }
          }, languageName(code))))));
    root.appendChild(overlay);
  }

  // Cambi del motore: la lingua ridisegna tutto, il resto solo le parti vive.
  let lastLang = runtime.language;
  let lastDone = '';
  runtime.onChange(() => {
    if (runtime.language !== lastLang) {
      lastLang = runtime.language;
      renderAll();
      return;
    }
    const done = course.lessons.map((l) => (runtime.lessonState(l.id).done ? 1 : 0)).join('');
    if (done !== lastDone) {
      lastDone = done;
      renderNav();
    }
    renderHeader();
    updateLive();
  });

  // Tempo attivo
  const activity = () => timer.activity();
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel']) {
    doc.addEventListener(type, activity, { passive: true, capture: true });
  }
  doc.addEventListener('visibilitychange', () => timer.setVisible(doc.visibilityState !== 'hidden'));
  const tickId = win.setInterval(() => {
    runtime.addTime(timer.tick());
    updateLive();
  }, 1000);
  const commitId = win.setInterval(() => runtime.commit('timer'), (course.scorm.commitSeconds || 30) * 1000);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    runtime.addTime(timer.tick());
    runtime.finish();
  };
  win.addEventListener('pagehide', finish);
  win.addEventListener('beforeunload', finish);

  renderAll();
  if (runtime.needsLanguageChoice) showLanguageChoice();

  return {
    timer,
    finish,
    rerender: renderAll,
    destroy() {
      win.clearInterval(tickId);
      win.clearInterval(commitId);
      if (observer) observer.disconnect();
    }
  };
}
