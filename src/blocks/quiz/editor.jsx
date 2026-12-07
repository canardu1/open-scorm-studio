import { RichText } from '../../editor/components/RichText.jsx';
import { IconCheck, IconClose, IconPlus } from '../../editor/components/icons.jsx';
import definition from './definition.js';
import { _ } from '../../shared/ui-i18n.js';

/** Card del blocco Quiz: domanda, risposte con la corretta segnata, aggiunta e rimozione. */
export function QuizEditor({ block, ctx }) {
  const multiple = block.variant === 'multiple';
  const trueFalse = block.variant === 'truefalse';
  const toggle = (index) => {
    if (multiple) ctx.set(['answers', index, 'correct'], !block.answers[index].correct, { coalesce: false });
    else ctx.set(['answers'], block.answers.map((a, i) => ({ ...a, correct: i === index })), { coalesce: false });
  };
  return (
    <div class="quiz-editor">
      <RichText
        value={ctx.text(block.question)}
        onChange={(html) => ctx.set(['question'], html, { translatable: true })}
        placeholder={ctx.placeholder(block.question, _('Scrivi la domanda'))}
        toolbar="focus"
        headings={false}
        className="rt-question"
        label={_('Domanda')}
      />
      <div class="answers" role="list">
        {block.answers.map((answer, index) => (
          <div class={`answer${answer.correct ? ' is-correct' : ''}`} role="listitem" key={answer.id}>
            <button
              type="button"
              class="answer-toggle"
              role={multiple ? 'checkbox' : 'radio'}
              aria-checked={answer.correct ? 'true' : 'false'}
              title={answer.correct ? _('Risposta corretta') : _('Segna come corretta')}
              onClick={() => toggle(index)}
            >
              {answer.correct && <IconCheck />}
            </button>
            <input
              type="text"
              value={ctx.text(answer.text)}
              placeholder={ctx.placeholder(answer.text, trueFalse ? '' : _('Risposta {n}', { n: index + 1 }))}
              aria-label={_('Risposta {n}', { n: index + 1 })}
              onInput={(e) => ctx.set(['answers', index, 'text'], e.currentTarget.value, { translatable: true })}
            />
            {!trueFalse && block.answers.length > 2 && (
              <button type="button" class="icon-btn answer-remove" title={_('Rimuovi risposta')} onClick={() => ctx.removeItem('answers', index)}>
                <IconClose />
              </button>
            )}
          </div>
        ))}
        {!trueFalse && block.answers.length < 26 && (
          <button type="button" class="answer-add" onClick={() => ctx.addItem('answers')}>
            <IconPlus /> {_('Aggiungi risposta')}
          </button>
        )}
      </div>
    </div>
  );
}

/** Sottotitolo nell'intestazione della card, es. "QUIZ · RISPOSTA SINGOLA". */
export function quizSubtitle(block) {
  const label = definition.props.variant.options[block.variant];
  return label ? _(label) : '';
}

export default { component: QuizEditor, inline: ['question', 'answers'], subtitle: quizSubtitle };
