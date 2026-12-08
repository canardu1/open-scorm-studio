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
    minTimeStart: 'Questa lezione richiede almeno {time} di attività.',
    nextIn: 'Lezione successiva tra {time}',
    nextBlocks: 'Completa le attività per proseguire ({done}/{total})',
    nextBoth: 'Completa le attività ({done}/{total}) · mancano {time}',
    nextReady: 'Puoi passare alla lezione successiva.',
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
    lockedHint: 'Completa le lezioni precedenti per sbloccare questa.',
    noLms: 'Nessun LMS rilevato: i progressi non vengono registrati.',
    localSaved: 'I progressi sono salvati in questo browser.',
    localReset: 'Ricomincia da capo',
    localResetConfirm: 'Cancellare i progressi salvati e ricominciare il corso?',
    trueLabel: 'Vero',
    falseLabel: 'Falso',
    callout_note: 'Nota',
    callout_tip: 'Suggerimento',
    callout_warning: 'Attenzione',
    flipHint: 'Clicca per girare',
    transcript: 'Trascrizione',
    listenToEnd: 'Ascolta fino alla fine per completare questo blocco.',
    watchToEnd: 'Guarda il video fino alla fine per completare questo blocco.',
    videoMissing: 'Video non disponibile.',
    testQuestions: '{n} domande',
    testThreshold: 'Soglia di superamento {n}%',
    testAttempts: 'Tentativi: {n}',
    startTest: 'Inizia la verifica',
    submitTest: 'Consegna',
    answerAll: 'Rispondi a tutte le domande per consegnare.',
    questionOf: 'Domanda {n} di {total}',
    testPassed: 'Verifica superata',
    testFailed: 'Verifica non superata',
    retryTest: 'Ripeti la verifica',
    retryWrong: 'Ripeti le domande sbagliate ({n})',
    correctWas: 'Risposta corretta:'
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
    minTimeStart: 'This lesson requires at least {time} of activity.',
    nextIn: 'Next lesson in {time}',
    nextBlocks: 'Complete the activities to continue ({done}/{total})',
    nextBoth: 'Complete the activities ({done}/{total}) · {time} left',
    nextReady: 'You can move on to the next lesson.',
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
    lockedHint: 'Complete the previous lessons to unlock this one.',
    noLms: 'No LMS detected: progress is not being recorded.',
    localSaved: 'Your progress is saved in this browser.',
    localReset: 'Start over',
    localResetConfirm: 'Delete your saved progress and start the course again?',
    trueLabel: 'True',
    falseLabel: 'False',
    callout_note: 'Note',
    callout_tip: 'Tip',
    callout_warning: 'Warning',
    flipHint: 'Click to flip',
    transcript: 'Transcript',
    listenToEnd: 'Listen to the end to complete this block.',
    watchToEnd: 'Watch the video to the end to complete this block.',
    videoMissing: 'Video not available.',
    testQuestions: '{n} questions',
    testThreshold: 'Passing score {n}%',
    testAttempts: 'Attempts: {n}',
    startTest: 'Start the test',
    submitTest: 'Submit',
    answerAll: 'Answer every question to submit.',
    questionOf: 'Question {n} of {total}',
    testPassed: 'Test passed',
    testFailed: 'Test not passed',
    retryTest: 'Retake the test',
    retryWrong: 'Retake the wrong questions ({n})',
    correctWas: 'Correct answer:'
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
