/** Testi dell'interfaccia del player. Lingue mancanti: si usa l'inglese. */
const STRINGS = {
  it: {
    lessons: 'Lezioni',
    lesson: 'Lezione',
    completed: 'Completata',
    locked: 'Bloccata',
    inProgress: 'In corso',
    progress: 'Avanzamento',
    next: 'Lezione successiva',
    prev: 'Lezione precedente',
    minTime: 'Tempo minimo: mancano {time}',
    minTimeDone: 'Tempo minimo raggiunto',
    language: 'Lingua',
    chooseLanguage: 'Scegli la lingua del corso',
    submit: 'Conferma',
    retry: 'Riprova',
    correct: 'Risposta corretta',
    wrong: 'Risposta errata',
    attemptsLeft: 'Tentativi rimasti: {n}',
    noAttempts: 'Tentativi esauriti',
    courseCompleted: 'Corso completato',
    score: 'Punteggio: {score}%',
    passed: 'Superato',
    failed: 'Non superato',
    lockedHint: 'Completa la lezione precedente per sbloccare questa.',
    noLms: 'Nessun LMS rilevato: i progressi non vengono registrati.',
    trueLabel: 'Vero',
    falseLabel: 'Falso'
  },
  en: {
    lessons: 'Lessons',
    lesson: 'Lesson',
    completed: 'Completed',
    locked: 'Locked',
    inProgress: 'In progress',
    progress: 'Progress',
    next: 'Next lesson',
    prev: 'Previous lesson',
    minTime: 'Minimum time: {time} left',
    minTimeDone: 'Minimum time reached',
    language: 'Language',
    chooseLanguage: 'Choose the course language',
    submit: 'Submit',
    retry: 'Try again',
    correct: 'Correct answer',
    wrong: 'Wrong answer',
    attemptsLeft: 'Attempts left: {n}',
    noAttempts: 'No attempts left',
    courseCompleted: 'Course completed',
    score: 'Score: {score}%',
    passed: 'Passed',
    failed: 'Not passed',
    lockedHint: 'Complete the previous lesson to unlock this one.',
    noLms: 'No LMS detected: progress is not being recorded.',
    trueLabel: 'True',
    falseLabel: 'False'
  }
};

const LANGUAGE_NAMES = { it: 'Italiano', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', pt: 'Português', ro: 'Română', pl: 'Polski', ar: 'العربية', zh: '中文' };

export function languageName(code) {
  return LANGUAGE_NAMES[String(code).split('-')[0]] || code;
}

export function uiStrings(lang) {
  const primary = String(lang || 'en').split('-')[0];
  const table = STRINGS[primary] || STRINGS.en;
  return (key, vars = {}) => (table[key] ?? STRINGS.en[key] ?? key).replace(/\{(\w+)\}/g, (_m, name) => String(vars[name] ?? ''));
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  return m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`;
}
