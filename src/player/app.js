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
  root.className = 'rq-app';
  clear(root);
  root.appendChild(
    h('header', { class: 'rq-header' },
      course.logo ? h('img', { class: 'rq-logo', src: course.logo, alt: '' }) : null,
      els.courseTitle = h('div', { class: 'rq-course-title' }),
      els.progress = h('div', { class: 'rq-progress' }),
      els.lang = course.languages.length > 1 ? h('select', { class: 'rq-lang', 'aria-label': 'Language' }) : null)
  );
  root.appendChild(
    h('div', { class: 'rq-layout' },
      els.nav = h('nav', { class: 'rq-nav' }),
      els.stage = h('main', { class: 'rq-stage', tabindex: '-1' }))
  );
  if (noLms) root.appendChild(els.noLms = h('div', { class: 'rq-banner' }));
  if (localSave) {
    root.appendChild(els.local = h('div', { class: 'rq-banner rq-banner--local' }, [
      els.localText = h('span', {}),
      els.localReset = h('button', { type: 'button', class: 'rq-link-button' })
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
      h('div', { class: 'rq-progress-label' }, `${ui('progress')} ${pct}%`,
        st.score !== null && runtime.hasAnyAnswer() ? h('span', { class: 'rq-score', text: ' · ' + ui('score', { score: st.score }) }) : null)
    );
    els.progress.appendChild(h('div', { class: 'rq-progress-track' }, h('div', { class: 'rq-progress-bar', style: `width:${pct}%` })));
    if (els.lang) els.lang.value = runtime.language;
    if (els.noLms) els.noLms.textContent = ui('noLms');
    if (els.local) {
      els.localText.textContent = ui('localSaved') + ' ';
      els.localReset.textContent = ui('localReset');
    }
  }

  function renderNav() {
    clear(els.nav);
    els.nav.appendChild(h('div', { class: 'rq-kicker', text: ui('lessons') }));
    const list = h('ol', { class: 'rq-lesson-list' });
    course.lessons.forEach((lesson, index) => {
      const locked = runtime.isLocked(lesson.id);
      const progress = runtime.lessonProgress(lesson.id);
      const current = runtime.state.current === lesson.id;
      const stateLabel = locked ? ui('locked') : progress.complete ? ui('completed') : `${progress.blocksDone}/${progress.blocksTotal}`;
      list.appendChild(h('li', {},
        h('button', {
          type: 'button',
          class: ['rq-lesson-item', current && 'is-current', locked && 'is-locked', progress.complete && 'is-done'].filter(Boolean).join(' '),
          disabled: locked,
          'aria-current': current ? 'step' : null,
          onclick: () => go(lesson.id)
        },
          h('span', { class: 'rq-lesson-number', text: String(index + 1).padStart(2, '0') }),
          h('span', { class: 'rq-lesson-text' },
            h('span', { class: 'rq-lesson-title', text: tr(lesson.title) }),
            h('span', { class: 'rq-lesson-state', text: stateLabel })))));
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
      languageName,
      timer
    };
  }

  function renderLesson() {
    if (observer) observer.disconnect();
    const lessonId = runtime.state.current;
    const index = course.lessons.findIndex((l) => l.id === lessonId);
    const lesson = course.lessons[index];
    clear(els.stage);
    if (!lesson) return;

    els.stage.appendChild(h('div', { class: 'rq-kicker', text: `${ui('lesson')} ${String(index + 1).padStart(2, '0')}` }));
    els.stage.appendChild(h('h1', { class: 'rq-lesson-heading', text: tr(lesson.title) }));
    els.time = h('div', { class: 'rq-time', role: 'status' });
    if (lesson.minTimeSeconds) els.stage.appendChild(els.time);

    const blocks = h('div', { class: 'rq-blocks' });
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
        class: ['rq-block', `rq-block--${block.type}`, block.cssClass].filter(Boolean).join(' '),
        'data-block-id': block.id
      });
      blocks.appendChild(wrapper);
      if (render) render(wrapper, block, blockContext(block));
      if (observer) observer.observe(wrapper);
      else runtime.markViewed(block.id);
    }

    const nav = h('div', { class: 'rq-lesson-nav' });
    const prev = course.lessons[index - 1];
    const next = course.lessons[index + 1];
    if (prev) nav.appendChild(h('button', { type: 'button', class: 'rq-button', onclick: () => go(prev.id) }, ui('prev')));
    if (next) {
      els.next = h('button', { type: 'button', class: 'rq-button rq-button--primary', onclick: () => go(next.id) }, ui('next'));
      nav.appendChild(els.next);
    } else {
      els.next = null;
      els.summary = h('div', { class: 'rq-summary' });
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
    if (els.time) {
      els.time.textContent = progress.timeOk ? ui('minTimeDone') : ui('minTime', { time: formatDuration(progress.remainingSeconds) });
      els.time.classList.toggle('is-done', progress.timeOk);
    }
    const index = course.lessons.findIndex((l) => l.id === lessonId);
    const next = course.lessons[index + 1];
    if (els.next && next) els.next.disabled = runtime.isLocked(next.id);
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
    const overlay = h('div', { class: 'rq-overlay', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'rq-dialog' },
        h('h2', { text: ui('chooseLanguage') }),
        h('div', { class: 'rq-lang-choices' },
          course.languages.map((code) => h('button', {
            type: 'button',
            class: 'rq-button',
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
