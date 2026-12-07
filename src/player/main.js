/*
 * RQ Studio player. Copyright (C) 2026 canardu1.
 * Parte di RQ Studio, distribuito con licenza GPLv3. Copiato in un pacchetto
 * generato dall'app, questo file può essere distribuito alle condizioni scelte
 * dall'autore del corso secondo la Output Exception (RUNTIME-LICENSE.txt).
 * Conserva questa nota.
 */

import { blockDefinitions } from '../blocks/definitions.js';
import { blockRenderers } from '../blocks/renderers.js';
import { CourseRuntime } from './runtime.js';
import { createScormClient, findApi } from './scorm-client.js';
import { mountPlayer } from './app.js';

function boot() {
  const course = window.COURSE_DATA;
  const root = document.getElementById('rq-player');
  if (!course || !root) {
    if (root) root.textContent = 'Dati del corso mancanti (course-data.js).';
    return;
  }
  const version = course.scorm.version;
  const api = version === 'none' ? null : findApi(window, version);
  const scorm = createScormClient({ version, api });
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm }).start();
  const player = mountPlayer({ root, runtime, renderers: blockRenderers, noLms: !scorm.initialized });
  window.RQ_PLAYER = { runtime, player, scorm };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
