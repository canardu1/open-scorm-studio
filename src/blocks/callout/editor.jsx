import { RichText } from '../../editor/components/RichText.jsx';
import { Segmented } from '../shared/ItemsEditor.jsx';
import definition from './definition.js';
import { _ } from '../../shared/ui-i18n.js';

export function CalloutEditor({ block, ctx }) {
  return (
    <div class={`callout-editor is-${block.kind}`}>
      <Segmented label={_('Tipo di box')} value={block.kind} options={definition.props.kind.options} onChange={(v) => ctx.set(['kind'], v, { coalesce: false })} />
      <input
        type="text"
        class="item-title"
        value={ctx.text(block.title)}
        placeholder={ctx.placeholder(block.title, _('Titolo (facoltativo)'))}
        aria-label={_('Titolo del box')}
        onInput={(e) => ctx.set(['title'], e.currentTarget.value, { translatable: true })}
      />
      <RichText
        value={ctx.text(block.html)}
        onChange={(html) => ctx.set(['html'], html, { translatable: true })}
        placeholder={ctx.placeholder(block.html, _('Testo del box'))}
        toolbar="focus"
        headings={false}
        onSlash={ctx.onSlash}
        label={_('Testo del box')}
      />
    </div>
  );
}

export default { component: CalloutEditor, inline: ['kind', 'title', 'html'], subtitle: (block) => {
  const label = definition.props.kind.options[block.kind];
  return label ? _(label) : '';
} };
