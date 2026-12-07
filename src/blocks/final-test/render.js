import { h, clear } from '../../player/dom.js';
import definition, { startAttempt, submitAttempt, attemptsLeft } from './definition.js';
import { correctIds } from '../quiz/definition.js';

export function render(container, block, ctx) {
  const root = h('div', { class: 'oss-final-test' });
  container.appendChild(root);
  const byId = new Map((block.questions || []).map((q) => [q.id, q]));
  const answerLabel = (question, answer) => {
    const label = ctx.t(answer.text);
    if (label || question.variant !== 'truefalse') return label;
    return ctx.ui(answer.id === 'false' ? 'falseLabel' : 'trueLabel');
  };

  const info = () => {
    const total = block.drawCount > 0 ? Math.min(block.drawCount, byId.size) : byId.size;
    const parts = [ctx.ui('testQuestions', { n: total }), ctx.ui('testThreshold', { n: block.passThreshold ?? 70 })];
    if (block.attempts) parts.push(ctx.ui('testAttempts', { n: block.attempts }));
    return h('div', { class: 'oss-test-info', text: parts.join(' · ') });
  };

  const intro = () => {
    clear(root);
    const html = ctx.t(block.intro);
    if (html) root.appendChild(h('div', { class: 'oss-test-intro', html }));
    root.appendChild(info());
    root.appendChild(h('button', {
      type: 'button',
      class: 'oss-button oss-button--primary oss-test-start',
      onclick: () => {
        ctx.update({ ...startAttempt(block, ctx.state()), running: true });
        draw();
      }
    }, ctx.ui('startTest')));
  };

  const running = () => {
    clear(root);
    const state = ctx.state();
    const ids = (state.draw || []).filter((id) => byId.has(id));
    const selected = { ...(state.selected || {}) };
    const submit = h('button', { type: 'button', class: 'oss-button oss-button--primary oss-test-submit' }, ctx.ui('submitTest'));
    const refresh = () => {
      submit.disabled = !ids.every((id) => (selected[id] || []).length);
    };
    ids.forEach((id, index) => {
      const question = byId.get(id);
      const multiple = question.variant === 'multiple';
      const list = h('div', { class: 'oss-quiz-answers', role: multiple ? 'group' : 'radiogroup' });
      const paint = () => {
        for (const button of list.children) {
          const on = (selected[id] || []).includes(button.dataset.answer);
          button.classList.toggle('is-selected', on);
          button.setAttribute('aria-checked', on ? 'true' : 'false');
        }
      };
      for (const answer of question.answers || []) {
        list.appendChild(h('button', {
          type: 'button',
          class: 'oss-answer',
          role: multiple ? 'checkbox' : 'radio',
          'aria-checked': 'false',
          'data-answer': answer.id,
          onclick: () => {
            const current = selected[id] || [];
            if (multiple) selected[id] = current.includes(answer.id) ? current.filter((a) => a !== answer.id) : current.concat(answer.id);
            else selected[id] = [answer.id];
            paint();
            refresh();
            ctx.update({ selected: { ...selected } });
          }
        }, h('span', { class: 'oss-answer-mark', 'aria-hidden': 'true' }), h('span', { class: 'oss-answer-text', text: answerLabel(question, answer) })));
      }
      root.appendChild(h('fieldset', { class: `oss-test-question oss-quiz--${question.variant}`, 'data-question': id },
        h('legend', { class: 'oss-kicker', text: ctx.ui('questionOf', { n: index + 1, total: ids.length }) }),
        h('div', { class: 'oss-quiz-question', html: ctx.t(question.question) }),
        list));
      paint();
    });
    submit.addEventListener('click', () => {
      const current = { ...ctx.state(), selected };
      ctx.update({ ...submitAttempt(block, current), selected, running: false });
      draw();
      root.scrollIntoView?.({ block: 'start' });
    });
    refresh();
    root.appendChild(h('div', { class: 'oss-quiz-footer' }, submit, h('span', { class: 'oss-test-hint', text: ctx.ui('answerAll') })));
  };

  const result = () => {
    clear(root);
    const state = ctx.state();
    const passed = definition.isPassed(block, state);
    const final = definition.isFinal(block, state);
    const score = Math.round((state.fraction || 0) * 100);
    root.appendChild(h('div', { class: `oss-test-result ${passed ? 'is-passed' : 'is-failed'}`, role: 'status' },
      h('div', { class: 'oss-test-score', text: score + '%' }),
      h('div', {},
        h('strong', { text: ctx.ui(passed ? 'testPassed' : 'testFailed') }),
        h('div', { text: ctx.ui('testThreshold', { n: block.passThreshold ?? 70 }) }))));
    const review = h('ol', { class: 'oss-test-review' });
    for (const id of state.set || []) {
      const question = byId.get(id);
      if (!question) continue;
      const ok = Boolean(state.results?.[id]);
      const correct = correctIds(question);
      review.appendChild(h('li', { class: ok ? 'is-correct' : 'is-wrong' },
        h('span', { class: 'oss-review-mark', 'aria-label': ctx.ui(ok ? 'correct' : 'wrong'), text: ok ? '✓' : '✗' }),
        h('div', {},
          h('div', { html: ctx.t(question.question) }),
          block.showCorrect && final && !ok
            ? h('div', { class: 'oss-review-correct', text: ctx.ui('correctWas') + ' ' + (question.answers || []).filter((a) => correct.includes(a.id)).map((a) => answerLabel(question, a)).join(', ') })
            : null)));
    }
    root.appendChild(review);
    const footer = h('div', { class: 'oss-quiz-footer' });
    if (!final) {
      const wrong = (state.set || []).filter((id) => !state.results?.[id]).length;
      const label = block.retryWrongOnly ? ctx.ui('retryWrong', { n: wrong }) : ctx.ui('retryTest');
      footer.appendChild(h('button', {
        type: 'button',
        class: 'oss-button oss-button--primary oss-test-retry',
        onclick: () => {
          ctx.update({ ...startAttempt(block, ctx.state()), running: true });
          draw();
        }
      }, label));
      if (block.attempts) footer.appendChild(h('span', { class: 'oss-quiz-attempts', text: ctx.ui('attemptsLeft', { n: attemptsLeft(block, state) }) }));
    } else if (!passed) {
      footer.appendChild(h('span', { class: 'oss-quiz-attempts', text: ctx.ui('noAttempts') }));
    }
    root.appendChild(footer);
  };

  const draw = () => {
    const state = ctx.state();
    if (state.running && (state.draw || []).length) running();
    else if ((state.attempts || 0) > 0) result();
    else intro();
  };
  draw();
}
