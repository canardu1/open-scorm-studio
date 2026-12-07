import { useState } from 'preact/hooks';
import { RichText } from '../../editor/components/RichText.jsx';
import { IconClose, IconPlus, IconUp, IconDown } from '../../editor/components/icons.jsx';
import { QuizEditor } from '../quiz/editor.jsx';
import quiz from '../quiz/definition.js';
import { questionsFromCsv } from '../../core/questions-csv.js';
import { _ } from '../../shared/ui-i18n.js';

const LABELS = { it: { trueLabel: 'Vero', falseLabel: 'Falso' }, en: { trueLabel: 'True', falseLabel: 'False' } };

export function FinalTestEditor({ block, ctx }) {
  const [report, setReport] = useState(null);
  const questions = block.questions || [];
  const drawn = block.drawCount > 0 ? Math.min(block.drawCount, questions.length) : questions.length;

  const importCsv = async () => {
    let file;
    try {
      file = await ctx.readTextFile(['csv', 'txt', 'tsv'], _('Importa domande da CSV'));
    } catch (error) {
      setReport({ added: 0, errors: [String(error.message || error)] });
      return;
    }
    if (!file) return;
    const { questions: found, errors } = questionsFromCsv(file.content, { labels: LABELS[ctx.lang.split('-')[0]] || LABELS.en });
    if (found.length) ctx.appendItems('questions', found);
    setReport({ name: file.name, added: found.length, errors });
  };

  return (
    <div class="final-test-editor">
      <RichText
        value={ctx.text(block.intro)}
        onChange={(html) => ctx.set(['intro'], html, { translatable: true })}
        placeholder={ctx.placeholder(block.intro, _('Introduzione: cosa verifica il test, quanto tempo serve…'))}
        toolbar="focus"
        headings={false}
        label={_('Introduzione')}
      />
      <p class="test-summary mono">
        {testSummary(block, questions.length, drawn)}
      </p>
      {questions.map((question, index) => {
        const sub = ctx.child(['questions', index]);
        return (
          <div class="item-card question-card" key={question.id}>
            <div class="item-head">
              <span class="kicker">{_('Domanda {n}', { n: String(index + 1).padStart(2, '0') })}</span>
              <select
                class="select-small"
                value={question.variant}
                aria-label={_('Tipo di domanda')}
                onChange={(e) => sub.set(['variant'], e.currentTarget.value, { coalesce: false })}
              >
                {quiz.props.variant.values.map((v) => {
                  const label = quiz.props.variant.options[v];
                  return <option value={v}>{_(label)}</option>;
                })}
              </select>
              <span class="item-actions">
                <button type="button" class="icon-btn" title={_('Sposta su')} disabled={index === 0} onClick={() => ctx.moveItem('questions', index, index - 1)}><IconUp /></button>
                <button type="button" class="icon-btn" title={_('Sposta giù')} disabled={index === questions.length - 1} onClick={() => ctx.moveItem('questions', index, index + 1)}><IconDown /></button>
                <button type="button" class="icon-btn" title={_('Rimuovi domanda')} disabled={questions.length <= 1} onClick={() => ctx.removeItem('questions', index)}><IconClose /></button>
              </span>
            </div>
            <QuizEditor block={question} ctx={sub} />
          </div>
        );
      })}
      <div class="row">
        <button type="button" class="answer-add" onClick={() => ctx.addItem('questions')}>
          <IconPlus /> {_('Aggiungi domanda')}
        </button>
        <button type="button" class="btn btn-small" onClick={importCsv}>{_('Importa da CSV…')}</button>
      </div>
      {report && (
        <div class={`import-report${report.errors.length ? ' has-errors' : ''}`} role="status">
          <strong>{importedMessage(report)}</strong>
          {report.errors.length > 0 && (
            <ul>
              {report.errors.slice(0, 8).map((e) => <li>{e}</li>)}
              {report.errors.length > 8 && <li>{_('… e altri {n} errori', { n: report.errors.length - 8 })}</li>}
            </ul>
          )}
          <span class="field-hint">{_('Formato: domanda; tipo (singola, multipla, vf); corrette (es. 1,3 oppure V); risposta 1; risposta 2; …')}</span>
          <button type="button" class="btn-link" onClick={() => setReport(null)}>{_('Chiudi')}</button>
        </div>
      )}
    </div>
  );
}

/** Riepilogo sotto l'introduzione: domande, quante se ne estraggono, soglia, tentativi. */
function testSummary(block, total, drawn) {
  const attempts = block.attempts;
  return [
    total === 1 ? _('{n} domanda in archivio', { n: total }) : _('{n} domande in archivio', { n: total }),
    drawn === 1 ? _('ne esce {n}', { n: drawn }) : _('ne escono {n}', { n: drawn }),
    _('soglia {n}%', { n: block.passThreshold ?? 70 }),
    attempts ? (attempts === 1 ? _('{n} tentativo', { n: attempts }) : _('{n} tentativi', { n: attempts })) : _('tentativi illimitati'),
    block.retryWrongOnly ? _('si ripetono solo le sbagliate') : ''
  ].filter(Boolean).join(' · ');
}

function importedMessage(report) {
  const n = report.added;
  if (!n) return _('Nessuna domanda importata.');
  if (report.name) return n === 1 ? _('{n} domanda importata da {file}.', { n, file: report.name }) : _('{n} domande importate da {file}.', { n, file: report.name });
  return n === 1 ? _('{n} domanda importata.', { n }) : _('{n} domande importate.', { n });
}

export default {
  component: FinalTestEditor,
  inline: ['intro', 'questions'],
  subtitle: (block) => {
    const n = (block.questions || []).length;
    const threshold = block.passThreshold ?? 70;
    return n === 1 ? _('{n} domanda · soglia {threshold}%', { n, threshold }) : _('{n} domande · soglia {threshold}%', { n, threshold });
  }
};
