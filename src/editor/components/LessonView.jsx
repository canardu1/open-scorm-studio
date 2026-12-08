/** Colonna centrale: la lezione aperta con i suoi blocchi come card grandi. */
import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { blockDefinitions } from '../../blocks/definitions.js';
import { blockEditors } from '../../blocks/editors.js';
import * as cmd from '../model/commands.js';
import { blockContext } from './block-context.js';
import { BlockPicker } from './BlockPicker.jsx';
import { Grip, IconClose, IconCopy, IconDown, IconPlus, IconUp } from './icons.jsx';
import { pad2, stripHtml } from '../use-store.js';
import { dragState } from './drag.js';
import { missingCounts } from '../../core/translations.js';
import { _ } from '../../shared/ui-i18n.js';

function AutoTextarea({ value, onInput, className, placeholder, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  });
  return <textarea ref={ref} rows={1} class={className} value={value} placeholder={placeholder} aria-label={label} onInput={onInput} />;
}

function summary(block, lang, defaultLang) {
  const pick = (v) => (v && typeof v === 'object' ? v[lang] || v[defaultLang] || '' : v || '');
  if (block.type === 'text') return stripHtml(pick(block.html));
  if (block.type === 'quiz') return stripHtml(pick(block.question));
  if (block.type === 'image') return pick(block.caption) || pick(block.alt) || pick(block.src);
  if (block.type === 'callout') return pick(block.title) || stripHtml(pick(block.html));
  if (block.type === 'accordion' || block.type === 'tabs') return (block.items || []).map((i) => pick(i.title)).filter(Boolean).join(' · ');
  if (block.type === 'flashcards') return (block.cards || []).map((c) => pick(c.front)).filter(Boolean).join(' · ');
  if (block.type === 'video') return pick(block.title) || (block.source === 'file' ? pick(block.src) : pick(block.url));
  if (block.type === 'audio') return pick(block.title) || pick(block.src);
  if (block.type === 'final-test') {
    const n = (block.questions || []).length;
    return n === 1 ? _('{n} domanda', { n }) : _('{n} domande', { n });
  }
  if (block.type === 'html') return stripHtml(block.html || '').slice(0, 80);
  return '';
}

function Gap({ lessonId, index, open, onToggle, onPick, store }) {
  const [over, setOver] = useState(false);
  const accepts = () => dragState.current?.kind === 'block';
  return (
    <div class={`gap${open ? ' is-open' : ''}${over ? ' is-over' : ''}`}>
      <div
        class="gap-line"
        onDragOver={(e) => {
          if (!accepts()) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = e.altKey ? 'copy' : 'move';
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (!accepts()) return;
          e.preventDefault();
          setOver(false);
          const { id } = dragState.current;
          dragState.current = null;
          store.apply((p) => (e.altKey ? cmd.duplicateBlock(p, id, { toLessonId: lessonId, toIndex: index }) : cmd.moveBlock(p, id, lessonId, index)));
        }}
      >
        <button type="button" class="gap-btn" title={open ? _('Chiudi') : _('Aggiungi un blocco qui')} aria-expanded={open} onClick={onToggle}>
          {open ? <IconClose /> : <IconPlus />}
        </button>
      </div>
      {open && <BlockPicker onPick={onPick} onClose={onToggle} />}
    </div>
  );
}

function BlockCard({ store, block, index, lesson, lessons, lang, windowKey, selected, collapsed, onCollapse, onSlash }) {
  const def = blockDefinitions.get(block.type);
  const editor = blockEditors[block.type];
  const ctx = blockContext({ store, block, lang, key: windowKey, onSlash });
  const select = () => {
    if (!selected) store.select({ lessonId: lesson.id, blockId: block.id });
  };
  const subtitle = editor?.subtitle?.(block);
  const others = lessons.filter((l) => l.id !== lesson.id);
  const { defaultLanguage } = store.project.course;
  const missing = missingCounts(store.project, blockDefinitions, lang).blocks[block.id] || 0;

  return (
    <article
      class={`card block-card${selected ? ' is-selected' : ''}${collapsed ? ' is-collapsed' : ''}`}
      data-block-id={block.id}
      onFocusIn={select}
      onMouseDown={select}
    >
      <span class="watermark" aria-hidden="true">{pad2(index + 1)}</span>
      <header class="block-head">
        <span
          class="drag-handle"
          draggable
          title={_('Trascina per spostare (⌥ per copiare)')}
          onDragStart={(e) => {
            dragState.current = { kind: 'block', id: block.id };
            e.dataTransfer.effectAllowed = 'copyMove';
            e.dataTransfer.setData('text/plain', block.id);
            e.dataTransfer.setDragImage(e.currentTarget.closest('.block-card'), 24, 24);
          }}
          onDragEnd={() => { dragState.current = null; }}
        >
          <Grip />
        </span>
        <span class="kicker">
          {_('Blocco')} // {def ? _(def.label) : block.type}
          {subtitle ? ` · ${subtitle}` : ''}
        </span>
        {missing > 0 && <span class="missing-badge" title={_('Testi ancora da tradurre in {lang}', { lang: lang.toUpperCase() })}>{_('{n} da tradurre', { n: missing })}</span>}
        {collapsed && <span class="block-summary">{summary(block, lang, defaultLanguage)}</span>}
        {block.label && !collapsed && <span class="block-label">{block.label}</span>}
        <span class="block-actions">
          {others.length > 0 && (
            <select
              class="copy-to"
              title={_("Copia in un'altra lezione")}
              value=""
              onChange={(e) => {
                const target = e.currentTarget.value;
                e.currentTarget.value = '';
                if (target) store.apply((p) => cmd.duplicateBlock(p, block.id, { toLessonId: target }));
              }}
            >
              <option value="">{_('Copia in…')}</option>
              {others.map((l) => <option value={l.id}>{l.title[lang] || l.title[defaultLanguage] || l.id}</option>)}
            </select>
          )}
          <button type="button" class="icon-btn" title={_('Duplica (⌘D)')} onClick={() => store.apply((p) => {
            const r = cmd.duplicateBlock(p, block.id);
            return { project: r.project, select: { blockId: r.blockId } };
          })}>
            <IconCopy />
          </button>
          <button type="button" class="icon-btn" title={collapsed ? _('Espandi') : _('Comprimi')} aria-expanded={!collapsed} onClick={() => onCollapse(block.id)}>
            {collapsed ? <IconDown /> : <IconUp />}
          </button>
          <button type="button" class="icon-btn" title={_('Elimina blocco')} onClick={() => store.apply((p) => cmd.removeBlock(p, block.id))}>
            <IconClose />
          </button>
        </span>
      </header>
      {!collapsed && (
        <div class="block-body">
          {editor ? <editor.component block={block} ctx={ctx} /> : <p class="field-hint">{_('Tipo di blocco non supportato: {type}', { type: block.type })}</p>}
        </div>
      )}
    </article>
  );
}

export function LessonView({ store, state, windowKey, ui, setUi }) {
  const { project, selection, lang } = state;
  const index = project.lessons.findIndex((l) => l.id === selection.lessonId);
  const lesson = project.lessons[index];
  const { defaultLanguage } = project.course;
  if (!lesson) {
    return (
      <section class="lesson-view empty-state">
        <p>{_('Nessuna lezione. Aggiungine una dalla colonna a sinistra.')}</p>
      </section>
    );
  }

  const openGap = ui.pickerAt && ui.pickerAt.lessonId === lesson.id ? ui.pickerAt.index : null;
  const toggleGap = (i) => setUi({ pickerAt: openGap === i ? null : { lessonId: lesson.id, index: i } });
  const pick = (i) => (type) => {
    setUi({ pickerAt: null });
    store.apply((p) => {
      const r = cmd.addBlock(p, lesson.id, type, { index: i, language: lang });
      return { project: r.project, select: { blockId: r.blockId } };
    });
    setTimeout(() => {
      const card = document.querySelector('.block-card.is-selected');
      card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      card?.querySelector('.rt-content, input')?.focus();
    }, 60);
  };
  const minutes = Math.round((lesson.minTimeSeconds || 0) / 60 * 10) / 10;
  const isLast = index === project.lessons.length - 1;
  const timeNotBinding = !isLast && lesson.minTimeSeconds > 0 && lesson.advance !== 'after-complete';

  return (
    <section class="lesson-view">
      <div class="kicker">{_('Lezione')} {pad2(index + 1)} // {lesson.blocks.length === 1 ? _('{n} blocco', { n: 1 }) : _('{n} blocchi', { n: lesson.blocks.length })}</div>
      <AutoTextarea
        className="display lesson-title"
        value={lesson.title[lang] ?? ''}
        placeholder={lang !== defaultLanguage ? lesson.title[defaultLanguage] : _('Titolo della lezione')}
        label={_('Titolo della lezione')}
        onInput={(e) => {
          const value = e.currentTarget.value.replace(/\n/g, ' ');
          store.apply((p) => cmd.setLessonField(p, lesson.id, 'title', value, lang), { coalesce: `${lesson.id}:title:${lang}` });
        }}
      />
      <div class="lesson-meta">
        <label class="meta-field">
          <span>{_('Tempo minimo')}</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={minutes}
            onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (Number.isFinite(n) && n >= 0) store.apply((p) => cmd.setLessonField(p, lesson.id, 'minTimeSeconds', Math.round(n * 60)), { coalesce: `${lesson.id}:min` });
            }}
          />
          <span>{_('min')}</span>
        </label>
        <label class="meta-field">
          <span>{_('Per andare avanti')}</span>
          <select
            value={isLast ? 'free' : lesson.advance || 'free'}
            disabled={isLast}
            title={isLast ? _('È l\'ultima lezione: non c\'è una lezione successiva.') : undefined}
            onChange={(e) => store.apply((p) => cmd.setLessonField(p, lesson.id, 'advance', e.currentTarget.value))}
          >
            <option value="free">{_('Subito')}</option>
            <option value="after-complete">{_('Dopo aver completato questa lezione')}</option>
          </select>
        </label>
        <button
          type="button"
          class="btn-link danger"
          onClick={() => {
            if (window.confirm(_('Eliminare la lezione «{title}» e i suoi {n} blocchi? Puoi annullare con ⌘Z.', { title: lesson.title[lang] || lesson.title[defaultLanguage] || lesson.id, n: lesson.blocks.length }))) {
              store.apply((p) => cmd.removeLesson(p, lesson.id));
            }
          }}
        >
          {_('Elimina lezione')}
        </button>
      </div>
      {timeNotBinding && (
        <p class="field-hint is-warning">
          {_('Con «Subito» il tempo minimo conta solo per il completamento: si può passare alla lezione successiva prima.')}{' '}
          <button type="button" class="btn-link" onClick={() => store.apply((p) => cmd.setLessonField(p, lesson.id, 'advance', 'after-complete'))}>{_('Blocca fino al completamento')}</button>
        </p>
      )}
      <p class="lesson-hint">{_('Trascina i blocchi per riordinarli. Clicca su un testo per modificarlo direttamente.')}</p>

      <div class="blocks">
        {lesson.blocks.length === 0 && <BlockPicker onPick={pick(0)} />}
        {lesson.blocks.map((block, i) => (
          <Fragment key={block.id}>
            <Gap lessonId={lesson.id} index={i} open={openGap === i} onToggle={() => toggleGap(i)} onPick={pick(i)} store={store} />
            <BlockCard
              store={store}
              block={block}
              index={i}
              lesson={lesson}
              lessons={project.lessons}
              lang={lang}
              windowKey={windowKey}
              selected={selection.blockId === block.id}
              collapsed={ui.collapsed.has(block.id)}
              onCollapse={(id) => {
                const next = new Set(ui.collapsed);
                next.has(id) ? next.delete(id) : next.add(id);
                setUi({ collapsed: next });
              }}
              onSlash={() => setUi({ pickerAt: { lessonId: lesson.id, index: i + 1 } })}
            />
          </Fragment>
        ))}
        {lesson.blocks.length > 0 && (
          <Gap lessonId={lesson.id} index={lesson.blocks.length} open={openGap === lesson.blocks.length} onToggle={() => toggleGap(lesson.blocks.length)} onPick={pick(lesson.blocks.length)} store={store} />
        )}
      </div>
    </section>
  );
}
