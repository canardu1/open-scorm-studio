# Checklist di rilascio

Da completare a mano per ogni versione principale (1.0, 2.0…), con i pacchetti dei corsi di esempio
(`npm run export:example` → `out/`, o gli allegati della release). Segna data e versione degli LMS e dei
browser usati.

## App

- [ ] Il .dmg scaricato da GitHub si installa e si apre seguendo la guida («Apri comunque» al primo avvio)
- [ ] L'app parte su un Mac Apple Silicon e su un Mac Intel
- [ ] Nuovo corso, corso di esempio, salvataggio, annulla/ripristina
- [ ] Export SCORM 1.2, SCORM 2004 e HTML del corso `catalogo-completo`
- [ ] Test SCORM integrato: completamento, «Esci e riprendi»
- [ ] Avviso di nuova versione (con una release di prova più recente)

## LMS

| Controllo | SCORM Cloud 1.2 | SCORM Cloud 2004 | Moodle 1.2 | Moodle 2004 |
|---|---|---|---|---|
| Il pacchetto si carica senza errori | | | | |
| Completamento e punteggio come previsto | | | | |
| Interactions della verifica finale | | | | |
| Uscita a metà e ripresa dallo stesso punto | | | | |
| Cambio di lingua a metà senza perdere i progressi | | | | |
| Verifica non superata → failed / incomplete come da impostazioni | | | | |

## Browser (player)

| Controllo | Chrome | Safari | Firefox | Edge | Safari iOS |
|---|---|---|---|---|---|
| Tutti i blocchi si vedono e funzionano | | | | | |
| Video MP4: sottotitoli e «visto fino alla fine» | | | | | |
| Video YouTube e Vimeo | | | | | |
| Export HTML: progressi ripresi dopo la chiusura | | | | | |
| Export HTML offline (modalità aereo) | | | | | |
