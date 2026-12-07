/**
 * Testo ricco modificato direttamente nella card (TipTap).
 * La cronologia di TipTap è disattivata: annulla/ripristina passano dallo store
 * dell'editor, così valgono per tutto il progetto e non solo per il campo.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import { IconList, IconLink } from './icons.jsx';
import { _ } from '../../shared/ui-i18n.js';

export function RichText({ value, onChange, placeholder = '', toolbar = 'focus', onSlash, className = '', headings = true, label }) {
  const host = useRef(null);
  const editorRef = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { onChange, onSlash, placeholder };
  const [, redraw] = useState(0);
  const [focused, setFocused] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');

  useEffect(() => {
    const editor = new Editor({
      element: host.current,
      extensions: [
        StarterKit.configure({
          undoRedo: false,
          heading: headings ? { levels: [2, 3] } : false,
          code: false,
          codeBlock: false,
          blockquote: false,
          horizontalRule: false,
          strike: false,
          link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }
        }),
        Placeholder.configure({ placeholder: () => callbacks.current.placeholder })
      ],
      content: value || '',
      editorProps: {
        attributes: { class: 'rt-content', 'aria-label': label || _('Testo'), role: 'textbox', 'aria-multiline': 'true' },
        handleTextInput(view, _from, _to, text) {
          if (text !== '/' || !callbacks.current.onSlash) return false;
          const { $from } = view.state.selection;
          if ($from.parent.textContent !== '') return false;
          callbacks.current.onSlash();
          return true;
        }
      },
      onUpdate: ({ editor: ed }) => callbacks.current.onChange(ed.isEmpty ? '' : ed.getHTML()),
      onTransaction: () => redraw((n) => n + 1),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false)
    });
    editorRef.current = editor;
    return () => editor.destroy();
  }, []);

  // Valore cambiato da fuori (annulla, cambio lingua): aggiorna il contenuto senza rimandarlo allo store.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const current = editor.isEmpty ? '' : editor.getHTML();
    if ((value || '') !== current) editor.commands.setContent(value || '', { emitUpdate: false });
  }, [value]);

  // Il segnaposto (es. il testo nella lingua predefinita) può cambiare.
  useEffect(() => {
    const editor = editorRef.current;
    if (editor) editor.view.dispatch(editor.state.tr.setMeta('placeholder', placeholder));
  }, [placeholder]);

  const editor = editorRef.current;
  const showToolbar = toolbar === 'always' || (toolbar === 'focus' && (focused || linkOpen));
  const run = (fn) => (event) => {
    event.preventDefault();
    if (editor) fn(editor.chain().focus()).run();
  };
  const active = (name, attrs) => (editor && editor.isActive(name, attrs) ? ' is-active' : '');

  const openLink = (event) => {
    event.preventDefault();
    setLinkValue(editor?.getAttributes('link').href || '');
    setLinkOpen(true);
  };
  const applyLink = (event) => {
    event.preventDefault();
    const href = linkValue.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (href) chain.setLink({ href: /^(https?:|mailto:)/.test(href) ? href : `https://${href}` }).run();
    else chain.unsetLink().run();
    setLinkOpen(false);
  };

  return (
    <div class={`rt ${className}${focused ? ' is-focused' : ''}`}>
      {toolbar !== 'none' && (
        <div class={`rt-toolbar${showToolbar ? '' : ' is-hidden'}`} onMouseDown={(e) => e.preventDefault()}>
          <button type="button" class={'rt-btn rt-bold' + active('bold')} title={_('Grassetto (⌘B)')} onMouseDown={run((c) => c.toggleBold())}>B</button>
          <button type="button" class={'rt-btn rt-italic' + active('italic')} title={_('Corsivo (⌘I)')} onMouseDown={run((c) => c.toggleItalic())}>I</button>
          {headings && <button type="button" class={'rt-btn' + active('heading', { level: 2 })} title={_('Titolo')} onMouseDown={run((c) => c.toggleHeading({ level: 2 }))}>H2</button>}
          <button type="button" class={'rt-btn' + active('bulletList')} title={_('Elenco puntato')} onMouseDown={run((c) => c.toggleBulletList())}><IconList /></button>
          <button type="button" class={'rt-btn' + active('link')} title="Link" onMouseDown={openLink}><IconLink /></button>
          {linkOpen && (
            <form class="rt-link" onSubmit={applyLink} onMouseDown={(e) => e.stopPropagation()}>
              <input
                type="text"
                value={linkValue}
                placeholder={_('https://… (vuoto per togliere il link)')}
                onInput={(e) => setLinkValue(e.currentTarget.value)}
                onKeyDown={(e) => e.key === 'Escape' && setLinkOpen(false)}
                ref={(el) => el && setTimeout(() => el.focus(), 0)}
              />
              <button type="submit" class="btn btn-small">OK</button>
            </form>
          )}
        </div>
      )}
      <div ref={host} />
    </div>
  );
}
