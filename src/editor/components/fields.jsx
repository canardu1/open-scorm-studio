/** Campi del pannello proprietà, generati dallo schema dei blocchi. */
import { RichText } from './RichText.jsx';
import { _ } from '../../shared/ui-i18n.js';

export function Field({ label, hint, children, inline = false }) {
  return (
    <label class={`field${inline ? ' field-inline' : ''}`}>
      {!inline && <span class="field-label">{label}</span>}
      {children}
      {inline && <span class="field-label">{label}</span>}
      {hint && <span class="field-hint">{hint}</span>}
    </label>
  );
}

/** Un campo per una proprietà dello schema. */
export function PropField({ name, spec, value, ctx, onChange }) {
  const label = spec.label ? _(spec.label) : name;
  const hint = spec.hint ? _(spec.hint) : undefined;
  const translated = spec.translatable ? ctx.text(value) : value;
  const set = (v, options) => onChange(v, { translatable: spec.translatable, ...options });

  switch (spec.kind) {
    case 'enum':
      return (
        <Field label={label} hint={hint}>
          <select value={value} onChange={(e) => set(e.currentTarget.value, { coalesce: false })}>
            {spec.values.map((v) => <option value={v}>{spec.options?.[v] ? _(spec.options[v]) : v}</option>)}
          </select>
        </Field>
      );
    case 'number':
      return (
        <Field label={label} hint={hint}>
          <input
            type="number"
            min={spec.min}
            max={spec.max}
            value={value}
            onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (e.currentTarget.value !== '' && Number.isFinite(n)) set(Math.max(spec.min ?? -Infinity, Math.min(spec.max ?? Infinity, n)));
            }}
          />
        </Field>
      );
    case 'boolean':
      return (
        <Field label={label} inline>
          <input type="checkbox" class="check" checked={Boolean(value)} onChange={(e) => set(e.currentTarget.checked, { coalesce: false })} />
        </Field>
      );
    case 'richtext':
      return (
        <div class="field">
          <span class="field-label">{label}</span>
          <RichText
            value={translated || ''}
            onChange={(html) => set(html)}
            placeholder={ctx.placeholder(value, '')}
            toolbar="focus"
            headings={false}
            className="rt-field"
            label={label}
          />
        </div>
      );
    case 'text':
      return (
        <Field label={label} hint={hint}>
          <input type="text" value={translated || ''} placeholder={ctx.placeholder(value, '')} onInput={(e) => set(e.currentTarget.value)} />
        </Field>
      );
    case 'code':
      return (
        <Field label={label} hint={hint}>
          <textarea class="code" rows={6} spellcheck={false} value={value || ''} onInput={(e) => set(e.currentTarget.value)} />
        </Field>
      );
    case 'media':
      return (
        <Field label={label}>
          <span class="media-field">
            <span class="media-name">{translated || _('Nessun file')}</span>
            <button
              type="button"
              class="btn btn-small"
              onClick={async (e) => {
                e.preventDefault();
                const rel = await ctx.importMedia(spec.accept, label);
                if (rel) set(rel, { coalesce: false });
              }}
            >
              {_('Scegli…')}
            </button>
          </span>
        </Field>
      );
    default:
      return null;
  }
}
