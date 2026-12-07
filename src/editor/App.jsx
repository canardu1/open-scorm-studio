/**
 * Componente principale: schermata iniziale oppure editor del progetto aperto.
 * Qui vivono salvataggio automatico, anteprima e comandi del menu.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { EditorStore } from './model/store.js';
import * as cmd from './model/commands.js';
import { useStore } from './use-store.js';
import { Welcome } from './components/Welcome.jsx';
import { TopBar } from './components/TopBar.jsx';
import { LessonsColumn } from './components/LessonsColumn.jsx';
import { LessonView } from './components/LessonView.jsx';
import { RightColumn, PlayerFrame } from './components/RightColumn.jsx';
import { SettingsTab } from './components/SettingsTab.jsx';
import { DesignTab } from './components/DesignTab.jsx';
import { TranslationsTab } from './components/TranslationsTab.jsx';
import { ExportTab, ExportResult } from './components/ExportTab.jsx';
import { LmsTest } from './components/LmsTest.jsx';
import { UpdateNotice } from './components/UpdateNotice.jsx';
import { _ } from '../shared/ui-i18n.js';

const SAVE_DELAY = 700;
const PREVIEW_DELAY = 600;

function ProjectEditor({ store, windowKey }) {
  const state = useStore(store);
  const [tab, setTab] = useState('content');
  const [ui, setUiState] = useState({ pickerAt: null, collapsed: new Set() });
  const setUi = useCallback((patch) => setUiState((u) => ({ ...u, ...patch })), []);
  const [saveStatus, setSaveStatus] = useState('saved');
  const [revision, setRevision] = useState(0);
  const [showPreview, setShowPreview] = useState(true);
  const [largePreview, setLargePreview] = useState(false);
  const [lastExport, setLastExport] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [lmsTest, setLmsTest] = useState(false);
  const saving = useRef(null);

  // ---------------------------------------------------------- salvataggio automatico
  const save = useCallback(async () => {
    if (saving.current) await saving.current;
    if (!store.dirty) return;
    const version = store.version;
    setSaveStatus('saving');
    saving.current = window.rq.saveProject(store.project)
      .then(() => {
        store.markSaved(version);
        setSaveStatus(store.dirty ? 'pending' : 'saved');
      })
      .catch((error) => {
        console.error(error);
        setSaveStatus('error');
      })
      .finally(() => { saving.current = null; });
    await saving.current;
  }, [store]);

  useEffect(() => {
    let timer = null;
    let previewTimer = null;
    let lastProject = store.project;
    let lastLang = store.state.lang;
    window.rq.updatePreview({ project: store.project, lang: store.state.lang });
    const unsubscribe = store.subscribe((s) => {
      if (s.project === lastProject && s.lang === lastLang) return;
      lastProject = s.project;
      lastLang = s.lang;
      if (store.dirty) {
        setSaveStatus('pending');
        window.rq.setDirty(true);
        clearTimeout(timer);
        timer = setTimeout(save, SAVE_DELAY);
      }
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        window.rq.updatePreview({ project: store.project, lang: store.state.lang });
        setRevision((r) => r + 1);
      }, PREVIEW_DELAY);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      clearTimeout(previewTimer);
    };
  }, [store, save]);

  // La lingua in modifica deve esistere ancora (es. dopo averla rimossa).
  useEffect(() => {
    if (!state.project.course.languages.includes(state.lang)) store.setUi({ lang: state.project.course.defaultLanguage });
  }, [state.project.course.languages, state.lang]);

  // ---------------------------------------------------------- export
  const runExport = useCallback(async (target) => {
    setExporting(true);
    try {
      await save();
      const result = await window.rq.exportCourse(target, store.project);
      if (result) setLastExport(result);
    } finally {
      setExporting(false);
    }
  }, [store, save]);

  // ---------------------------------------------------------- comandi dal menu
  useEffect(() => window.rq.onCommand(async (command) => {
    const [name, arg] = command.split(':');
    const { selection } = store.state;
    switch (name) {
      case 'undo': store.undo(); break;
      case 'redo': store.redo(); break;
      case 'save': await save(); break;
      case 'flush': await save(); window.rq.flushed(); break;
      case 'preview': setLargePreview((v) => !v); break;
      case 'export': runExport(store.project.course.scorm?.version === '1.2' ? 'scorm12' : 'scorm2004'); break;
      case 'tab': setTab({ content: 'content', design: 'design', translations: 'translations', settings: 'settings', export: 'export' }[arg] || 'content'); break;
      case 'duplicate':
        if (selection.blockId) store.apply((p) => {
          const r = cmd.duplicateBlock(p, selection.blockId);
          return { project: r.project, select: { blockId: r.blockId } };
        });
        break;
      case 'delete':
        if (selection.blockId) store.apply((p) => cmd.removeBlock(p, selection.blockId));
        break;
      // usati dagli screenshot di sviluppo (RQ_COMMANDS)
      case 'select': {
        const found = cmd.findBlock(store.project, arg);
        if (found) store.select({ lessonId: found.lesson.id, blockId: arg });
        else store.select({ lessonId: arg, blockId: null });
        setTimeout(() => document.querySelector('.block-card.is-selected')?.scrollIntoView({ block: 'center' }), 50);
        break;
      }
      case 'picker': {
        const found = cmd.findBlock(store.project, arg);
        if (found) setUi({ pickerAt: { lessonId: found.lesson.id, index: found.index + 1 } });
        break;
      }
      case 'lang': store.setUi({ lang: arg }); break;
      case 'lmstest': setLmsTest(true); break;
      case 'scroll': window.scrollTo(0, Number(arg) || 0); break;
      default: break;
    }
  }), [store, save, runExport]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (lmsTest) setLmsTest(false);
        else if (largePreview) setLargePreview(false);
        else if (ui.pickerAt) setUi({ pickerAt: null });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [largePreview, ui.pickerAt, lmsTest]);

  return (
    <div class="editor">
      <TopBar
        store={store}
        state={state}
        tab={tab}
        setTab={setTab}
        saveStatus={saveStatus}
        onPreview={() => setLargePreview(true)}
        onExport={() => runExport(state.project.course.scorm?.version === '1.2' ? 'scorm12' : 'scorm2004')}
      />
      {tab === 'content' && (
        <main class={`workspace${showPreview ? '' : ' no-preview'}`}>
          <LessonsColumn store={store} state={state} onOpenSettings={() => setTab('settings')} />
          <div class="center-col">
            {lastExport && <ExportResult result={lastExport} key={lastExport.outputPath || lastExport.error} />}
            <LessonView store={store} state={state} windowKey={windowKey} ui={ui} setUi={setUi} />
          </div>
          <RightColumn
            store={store}
            state={state}
            windowKey={windowKey}
            revision={revision}
            showPreview={showPreview}
            onOpenLarge={() => setLargePreview(true)}
          />
        </main>
      )}
      {tab === 'translations' && <TranslationsTab store={store} state={state} />}
      {tab === 'settings' && <SettingsTab store={store} state={state} />}
      {tab === 'design' && <DesignTab store={store} state={state} windowKey={windowKey} revision={revision} />}
      {tab === 'export' && <ExportTab runExport={runExport} lastExport={lastExport} busy={exporting} onTest={async () => { await save(); setLmsTest(true); }} />}
      {lmsTest && <LmsTest windowKey={windowKey} onClose={() => setLmsTest(false)} />}
      {largePreview && (
        <div class="overlay" role="dialog" aria-modal="true" aria-label={_('Anteprima')}>
          <div class="overlay-bar">
            <span class="kicker accent">{_('Anteprima // Player')}</span>
            <button type="button" class="btn" onClick={() => setLargePreview(false)}>{_('Chiudi (Esc)')}</button>
          </div>
          <PlayerFrame windowKey={windowKey} revision={revision} selection={state.selection} className="is-large" />
        </div>
      )}
    </div>
  );
}

export function App() {
  const [boot, setBoot] = useState(null);
  const [opened, setOpened] = useState(null);
  const [error, setError] = useState(null);

  const open = useCallback((payload) => {
    if (!payload) return;
    if (payload.error) return setError(payload.error);
    setError(null);
    setOpened({ store: new EditorStore({ project: payload.project, dir: payload.dir }), key: payload.key, dir: payload.dir });
  }, []);

  useEffect(() => {
    window.rq.startup().then((info) => {
      setBoot(info);
      if (info.open) open(info.open);
      setTimeout(() => window.rq.ready(), 50);
    });
    return window.rq.onOpen(open);
  }, [open]);

  if (!boot) return null;
  if (!opened) {
    return (
      <>
      <UpdateNotice />
      <Welcome
        recent={boot.recent}
        error={error}
        onNew={async () => open(await window.rq.newProject())}
        onOpen={async (dir) => open(await window.rq.openProject(dir))}
        onExample={async () => open(await window.rq.openExample())}
      />
      </>
    );
  }
  return (
    <>
      <UpdateNotice />
      <ProjectEditor store={opened.store} windowKey={opened.key} key={opened.dir} />
    </>
  );
}
