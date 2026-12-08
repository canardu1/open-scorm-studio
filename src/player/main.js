/*
 * Open SCORM Studio player. Copyright (C) 2026 canardu1.
 * Parte di Open SCORM Studio, distribuito con licenza GPLv3. Copiato in un pacchetto
 * generato dall'app, questo file può essere distribuito alle condizioni scelte
 * dall'autore del corso secondo la Output Exception (RUNTIME-LICENSE.txt).
 * Conserva questa nota.
 */

import { blockDefinitions } from '../blocks/definitions.js';
import { blockRenderers } from '../blocks/renderers.js';
import { CourseRuntime } from './runtime.js';
import { createScormClient, findApi } from './scorm-client.js';
import { mountPlayer } from './app.js';
import { createLocalLms } from './local-lms.js';

function boot() {
  const course = window.COURSE_DATA;
  const root = document.getElementById('oss-player');
  if (!course || !root) {
    if (root) root.textContent = 'Dati del corso mancanti (course-data.js).';
    return;
  }
  let version = course.scorm.version;
  let api = version === 'none' ? null : findApi(window, version);
  // Export HTML: i progressi restano nel browser (localStorage), come se ci fosse un LMS.
  const local = version === 'none' && !course.preview ? createLocalLms(window, course.id) : null;
  if (local) {
    api = local;
    version = '2004';
  }
  const scorm = createScormClient({ version, api });
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm }).start();
  const player = mountPlayer({
    root,
    runtime,
    renderers: blockRenderers,
    noLms: !scorm.initialized && !course.preview,
    localSave: local ? () => { local.reset(); window.location.reload(); } : null
  });
  window.RQ_PLAYER = { runtime, player, scorm };
  if (course.preview) listenToEditor(runtime, player);
}

/** Anteprima nell'editor: l'editor chiede di mostrare la lezione e il blocco selezionati. */
function listenToEditor(runtime, player) {
  const focus = (lessonId, blockId) => {
    if (lessonId && runtime.state.current !== lessonId && runtime.setCurrentLesson(lessonId, { force: true })) player.rerender();
    const el = blockId && document.querySelector(`[data-block-id="${blockId}"]`);
    document.querySelectorAll('.oss-block.is-focused').forEach((b) => b.classList.remove('is-focused'));
    if (el) {
      el.classList.add('is-focused');
      el.scrollIntoView({ block: 'center' });
    }
  };
  window.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'oss-preview-focus') focus(data.lessonId, data.blockId);
  });
  const initial = new URLSearchParams(window.location.search);
  focus(initial.get('lesson'), initial.get('block'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
