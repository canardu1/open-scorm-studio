import { h, clear } from '../../player/dom.js';
import definition, { isCorrectSelection, attemptsLeft } from './definition.js';

function shuffled(list, seed) {
  // Ordine stabile per lo stesso blocco: l'ordine non cambia a ogni rendering.
  let x = 0;
  for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) | 0;
  const random = () => {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    return x / 0x7fffffff;
  };
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function render(container, block, ctx) {
  const root = h('div', { class: `oss-quiz oss-quiz--${block.variant} oss-quiz-layout--${block.layout || 'grid'}` });
  container.appendChild(root);
  const multiple = block.variant === 'multiple';
  const answers = block.shuffle ? shuffled(block.answers, block.id) : block.answers;
  let selection = [];

  const draw = () => {
    const state = ctx.state();
    const final = definition.isFinal(block, state);
    const answered = (state.attempts || 0) > 0;
    if (!selection.length && state.selected) selection = state.selected.slice();
    clear(root);

    root.appendChild(h('div', { class: 'oss-quiz-question', html: ctx.t(block.question) }));
    const list = h('div', { class: 'oss-quiz-answers', role: multiple ? 'group' : 'radiogroup' });
    answers.forEach((answer) => {
      const selected = selection.includes(answer.id);
      const classes = ['oss-answer'];
      if (selected) classes.push('is-selected');
      if (final) {
        if (answer.correct) classes.push('is-correct');
        else if (selected) classes.push('is-wrong');
      }
      let label = ctx.t(answer.text);
      if (!label && block.variant === 'truefalse') label = ctx.ui(answer.id === 'false' ? 'falseLabel' : 'trueLabel');
      list.appendChild(
        h('button', {
          type: 'button',
          class: classes.join(' '),
          role: multiple ? 'checkbox' : 'radio',
          'aria-checked': selected ? 'true' : 'false',
          'data-answer': answer.id,
          disabled: final,
          onclick: () => {
            if (multiple) selection = selected ? selection.filter((id) => id !== answer.id) : selection.concat(answer.id);
            else selection = [answer.id];
            draw();
          }
        }, h('span', { class: 'oss-answer-mark', 'aria-hidden': 'true' }), h('span', { class: 'oss-answer-text', text: label }))
      );
    });
    root.appendChild(list);

    const footer = h('div', { class: 'oss-quiz-footer' });
    if (!final) {
      footer.appendChild(h('button', {
        type: 'button',
        class: 'oss-button oss-button--primary oss-quiz-submit',
        disabled: !selection.length,
        onclick: () => {
          const correct = isCorrectSelection(block, selection);
          ctx.update({ selected: selection.slice(), attempts: (state.attempts || 0) + 1, correct });
          draw();
        }
      }, ctx.ui(answered ? 'retry' : 'submit')));
    }
    if (answered) {
      const ok = Boolean(state.correct);
      const feedback = ctx.t(ok ? block.feedbackCorrect : block.feedbackWrong);
      footer.appendChild(h('div', { class: `oss-feedback ${ok ? 'is-correct' : 'is-wrong'}`, role: 'status' },
        h('strong', { text: ctx.ui(ok ? 'correct' : 'wrong') }),
        feedback ? h('div', { html: feedback }) : null));
      if (!ok && block.attempts) {
        const left = attemptsLeft(block, state);
        footer.appendChild(h('div', { class: 'oss-quiz-attempts', text: left ? ctx.ui('attemptsLeft', { n: left }) : ctx.ui('noAttempts') }));
      }
    }
    root.appendChild(footer);
  };
  draw();
}
