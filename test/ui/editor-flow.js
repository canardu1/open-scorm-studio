/*
 * Prova dell'interfaccia vera: eseguita dentro la finestra dell'editor da scripts/ui-test.js.
 * Crea una lezione, la scrive come farebbe un utente e restituisce cosa vede.
 */
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const setVal = (el, v) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const type = async (el, text) => {
    if (!el) throw new Error(`Campo non trovato per «${text}». Blocchi: ${$$('.block-card').map((c) => c.querySelector('.kicker').textContent + (c.classList.contains('is-selected') ? ' [sel]' : '')).join(' | ')}`);
    el.focus();
    document.execCommand('insertText', false, text);
    await sleep(60);
  };
  const tile = (name) => $$('.picker-tile').find((t) => t.querySelector('.picker-name')?.textContent === name);
  const lastGap = () => $$('.gap-btn').at(-1);
  const out = {};

  $$('button').find((b) => b.textContent.includes('Nuova lezione')).click();
  await sleep(150);
  out.lessonCards = $$('.lesson-card').length;
  setVal($('.lesson-title'), 'Emergenze e primo soccorso');
  await sleep(100);

  tile('Testo').click();
  await sleep(350);
  await type($('.block-card.is-selected .rt-content'), 'Chiama il 112');

  lastGap().click();
  await sleep(120);
  tile('Quiz').click();
  await sleep(350);
  await type($('.block-card.is-selected .rt-content'), 'Numero unico di emergenza?');
  const answers = $$('.block-card.is-selected .answer input');
  setVal(answers[0], '112');
  await sleep(60);
  setVal(answers[1], '118');
  await sleep(60);
  setVal(answers[1], '113');
  await sleep(1500);
  out.savedStatus = $('.save-status').textContent;

  // Annulla toglie la digitazione dell'ultima risposta (un solo passo), Ripristina la rimette
  $('.topbar [title^="Annulla"]').click();
  await sleep(100);
  out.afterUndo = $$('.block-card.is-selected .answer input').map((i) => i.value);
  $('.topbar [title^="Ripristina"]').click();
  await sleep(100);
  out.afterRedo = $$('.block-card.is-selected .answer input').map((i) => i.value);

  // «/» su una riga vuota apre la griglia invece di scrivere il carattere
  lastGap().click();
  await sleep(120);
  tile('Testo').click();
  await sleep(350);
  await type($('.block-card.is-selected .rt-content'), '/');
  out.slashOpensPicker = Boolean($('.gap.is-open .picker'));
  out.slashNotTyped = $('.block-card.is-selected .rt-content').textContent === '';
  tile('Immagine').click();
  await sleep(350);
  out.blockKinds = $$('.block-card .block-head .kicker').map((k) => k.textContent);

  // Duplica ed elimina dalla card
  const quizCard = $$('.block-card').find((c) => c.textContent.includes('Numero unico'));
  quizCard.querySelector('[title^="Duplica"]').click();
  await sleep(120);
  out.afterDuplicate = $$('.block-card').length;
  $('.block-card.is-selected [title="Elimina blocco"]').click();
  await sleep(120);
  out.afterDelete = $$('.block-card').length;

  // Lingua inglese: i testi mancanti mostrano l'italiano come segnaposto
  const langSelect = $('.lang-select');
  langSelect.value = 'en';
  langSelect.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(350);
  out.englishPlaceholder = $$('.answer input')[0]?.getAttribute('placeholder') || '';
  langSelect.value = 'it';
  langSelect.dispatchEvent(new Event('change', { bubbles: true }));

  await sleep(1500);
  out.finalStatus = $('.save-status').textContent;
  return out;
})()
