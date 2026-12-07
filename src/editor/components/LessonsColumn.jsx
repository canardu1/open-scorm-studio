/** Colonna sinistra: lezioni trascinabili e scheda del corso. */
import { useState } from 'preact/hooks';
import * as cmd from '../model/commands.js';
import { pad2 } from '../use-store.js';
import { dragState } from './drag.js';
import { blockDefinitions } from '../../blocks/definitions.js';
import { missingCounts } from '../../core/translations.js';
import { _ } from '../../shared/ui-i18n.js';

function LessonCard({ store, lesson, index, selected, lang, defaultLang }) {
  const [over, setOver] = useState(null);
  const title = lesson.title[lang] || lesson.title[defaultLang] || lesson.id;
  const count = lesson.blocks.length;
  return (
    <li>
      <button
        type="button"
        class={`lesson-card${selected ? ' is-selected' : ''}${over ? ` is-over-${over}` : ''}`}
        draggable
        onClick={() => store.select({ lessonId: lesson.id, blockId: null })}
        onDragStart={(e) => {
          dragState.current = { kind: 'lesson', id: lesson.id };
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', lesson.id);
        }}
        onDragEnd={() => { dragState.current = null; }}
        onDragOver={(e) => {
          const drag = dragState.current;
          if (!drag) return;
          if (drag.kind === 'lesson' && drag.id === lesson.id) return;
          e.preventDefault();
          if (drag.kind === 'block') setOver('inside');
          else {
            const rect = e.currentTarget.getBoundingClientRect();
            setOver(e.clientY < rect.top + rect.height / 2 ? 'before' : 'after');
          }
        }}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => {
          const drag = dragState.current;
          const where = over;
          setOver(null);
          if (!drag) return;
          e.preventDefault();
          dragState.current = null;
          if (drag.kind === 'block') {
            store.apply((p) => (e.altKey ? cmd.duplicateBlock(p, drag.id, { toLessonId: lesson.id }) : cmd.moveBlock(p, drag.id, lesson.id, lesson.blocks.length)));
          } else {
            store.apply((p) => {
              const from = p.lessons.findIndex((l) => l.id === drag.id);
              let to = index + (where === 'after' ? 1 : 0);
              if (from < to) to -= 1;
              return cmd.moveLesson(p, drag.id, to);
            });
          }
        }}
      >
        <span class="lesson-num">{pad2(index + 1)}</span>
        <span class="lesson-info">
          <span class="lesson-name">{title}</span>
          <span class="lesson-count">{count === 1 ? _('{n} blocco', { n: count }) : _('{n} blocchi', { n: count })}{selected ? ` · ${_('in modifica')}` : ''}</span>
          {(() => {
            const n = missingCounts(store.project, blockDefinitions, store.state.lang).lessons[lesson.id] || 0;
            return n > 0 ? <span class="missing-badge">{_('{n} da tradurre', { n })}</span> : null;
          })()}
        </span>
      </button>
    </li>
  );
}

export function LessonsColumn({ store, state, onOpenSettings }) {
  const { project, selection, lang } = state;
  const { course } = project;
  const blocks = project.lessons.reduce((n, l) => n + l.blocks.length, 0);
  const scorm = course.scorm || {};
  return (
    <aside class="left-col">
      <section class="card panel">
        <div class="kicker accent">Curriculum</div>
        <h2 class="display panel-title">{_('Lezioni')}</h2>
        <ol class="lesson-list">
          {project.lessons.map((lesson, i) => (
            <LessonCard store={store} lesson={lesson} index={i} selected={lesson.id === selection.lessonId} lang={lang} defaultLang={course.defaultLanguage} />
          ))}
        </ol>
        <button
          type="button"
          class="btn btn-light btn-block"
          onClick={() => store.apply((p) => {
            const r = cmd.addLesson(p, { language: lang });
            return { project: r.project, select: { lessonId: r.lessonId, blockId: null } };
          })}
        >
          + {_('Nuova lezione')}
        </button>
      </section>

      <button type="button" class="card panel course-card" onClick={onOpenSettings} title={_('Apri le impostazioni del corso')}>
        <div class="kicker">{_('Corso')}</div>
        <div class="course-title">{course.title[lang] || course.title[course.defaultLanguage]}</div>
        <div class="chips">
          <span class="chip">SCORM {scorm.version || '2004'}</span>
          <span class="chip">{_('Soglia {n}%', { n: scorm.passThreshold ?? 70 })}</span>
          <span class="chip">{blocks === 1 ? _('{n} blocco', { n: blocks }) : _('{n} blocchi', { n: blocks })}</span>
          {course.languages.length > 1 && <span class="chip">{course.languages.map((l) => l.toUpperCase()).join(' · ')}</span>}
        </div>
      </button>
    </aside>
  );
}
