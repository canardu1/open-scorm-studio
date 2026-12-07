import { useState } from 'preact/hooks';
import { RichText } from '../../editor/components/RichText.jsx';
import { IconClose, IconPlus, IconUp, IconDown } from '../../editor/components/icons.jsx';
import { QuizEditor } from '../quiz/editor.jsx';
import quiz from '../quiz/definition.js';
import { questionsFromCsv } from '../../core/questions-csv.js';

const LABELS = { it: { trueLabel: 'Vero', falseLabel: 'Falso' }, en: { trueLabel: 'True', falseLabel: 'False' } };

export function FinalTestEditor({ block, ctx }) {
  const [report, setReport] = useState(null);
  const questions = block.questions || [];
  const drawn = block.drawCount > 0 ? Math.min(block.drawCount, questions.length) : questions.length;

  const importCsv = async () => {
    let file;
    try {
      file = await ctx.readTextFile(['csv', 'txt', 'tsv'], 'Importa domande da CSV');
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
        placeholder={ctx.placeholder(block.intro, 'Introduzione: cosa verifica il test, quanto tempo serve…')}
        toolbar="focus"
        headings={false}
        label="Introduzione"
      />
      <p class="test-summary mono">
        {questions.length} domande in archivio · ne {drawn === 1 ? 'esce' : 'escono'} {drawn} · soglia {block.passThreshold ?? 70}% · {block.attempts ? `${block.attempts} tentativi` : 'tentativi illimitati'}
        {block.retryWrongOnly ? ' · si ripetono solo le sbagliate' : ''}
      </p>
      {questions.map((question, index) => {
        const sub = ctx.child(['questions', index]);
        return (
          <div class="item-card question-card" key={question.id}>
            <div class="item-head">
              <span class="kicker">Domanda {String(index + 1).padStart(2, '0')}</span>
              <select
                class="select-small"
                value={question.variant}
                aria-label="Tipo di domanda"
                onChange={(e) => sub.set(['variant'], e.currentTarget.value, { coalesce: false })}
              >
                {quiz.props.variant.values.map((v) => <option value={v}>{quiz.props.variant.options[v]}</option>)}
              </select>
              <span class="item-actions">
                <button type="button" class="icon-btn" title="Sposta su" disabled={index === 0} onClick={() => ctx.moveItem('questions', index, index - 1)}><IconUp /></button>
                <button type="button" class="icon-btn" title="Sposta giù" disabled={index === questions.length - 1} onClick={() => ctx.moveItem('questions', index, index + 1)}><IconDown /></button>
                <button type="button" class="icon-btn" title="Rimuovi domanda" disabled={questions.length <= 1} onClick={() => ctx.removeItem('questions', index)}><IconClose /></button>
              </span>
            </div>
            <QuizEditor block={question} ctx={sub} />
          </div>
        );
      })}
      <div class="row">
        <button type="button" class="answer-add" onClick={() => ctx.addItem('questions')}>
          <IconPlus /> Aggiungi domanda
        </button>
        <button type="button" class="btn btn-small" onClick={importCsv}>Importa da CSV…</button>
      </div>
      {report && (
        <div class={`import-report${report.errors.length ? ' has-errors' : ''}`} role="status">
          <strong>{report.added ? `${report.added} domande importate${report.name ? ` da ${report.name}` : ''}.` : 'Nessuna domanda importata.'}</strong>
          {report.errors.length > 0 && (
            <ul>
              {report.errors.slice(0, 8).map((e) => <li>{e}</li>)}
              {report.errors.length > 8 && <li>… e altri {report.errors.length - 8} errori</li>}
            </ul>
          )}
          <span class="field-hint">Formato: domanda; tipo (singola, multipla, vf); corrette (es. 1,3 oppure V); risposta 1; risposta 2; …</span>
          <button type="button" class="btn-link" onClick={() => setReport(null)}>Chiudi</button>
        </div>
      )}
    </div>
  );
}

export default {
  component: FinalTestEditor,
  inline: ['intro', 'questions'],
  subtitle: (block) => `${(block.questions || []).length} domande · soglia ${block.passThreshold ?? 70}%`
};
