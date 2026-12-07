# Gamification roadmap

[Italiano](gamification.it.md) · Main roadmap: [README](../README.md#roadmap)

Game elements for Open SCORM Studio courses. Everything must work **inside a normal SCORM package**,
with no server of our own: points, badges and progress are saved in the course state
(`suspend_data`) and what matters goes to the LMS as score, objectives and interactions.
There are no dates yet: the order follows the votes on the issues.

## G1 — Points, badges, levels

- **Points (XP)** for completed blocks, correct answers and finished lessons, with values set by the author
- **Badges** with simple rules: lesson completed, quiz without mistakes, N correct answers in a row,
  final test passed on the first try. In SCORM 2004 each badge can also be an LMS objective
- **Levels** based on points, with a progress bar in the player
- **Feedback** when something is earned: animation, sound (optional), a short message
- A **"Gamification" section** in Settings, off by default, and a recap screen at the end of the course

## G2 — Game mechanics in the blocks

- **Timed quiz** and **lives** in the final test (lose them all and you start over)
- **Quiz show**: questions one at a time with countdown and score
- **Small word and memory games**: memory (pairs of cards), crossword, word search, hangman
- **Sort and match**, together with drag and drop ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- **Branching scenarios with points**: every choice changes the score and the ending ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- **Escape room lesson**: the next lesson unlocks with a code found in the content

## G3 — Story and map

- **Course map**: lessons become places or levels on an image, unlocked one after the other
- **Guide character** that introduces lessons and comments on the answers
- **Story frames** between lessons (image, text, choice)

## G4 — Web games, including Godot

A **"Web game" block** that runs a game exported for the browser inside the course and lets it talk
to SCORM:

- the author imports the zip of an HTML5 export (**Godot**, but also Unity WebGL, Construct, Phaser, GDevelop…);
  the files go into the package and the game runs in an isolated frame
- the game uses a small API: `complete()`, `score(0..1)`, `report(id, answer, correct)` for an
  interaction, `save(data)` / `load()` to resume where the learner left off. The course then
  decides what goes to the LMS
- for Godot: a ready-made **addon** (`OssBridge` singleton in GDScript, using `JavaScriptBridge`) and an
  example project to start from
- in the editor: the game runs in the preview and the built-in SCORM test shows its calls

**Godot technical notes.** It is feasible: Godot 4 exports to the web (WebAssembly) and from GDScript
can call the page's JavaScript, which is all the bridge needs. Points to watch:

- export **without threads** (option available from Godot 4.3): the threaded build needs special HTTP
  headers (cross-origin isolation) that LMSs do not send
- **size**: a Godot 4 game weighs at least ~10 MB compressed; fine for an LMS, heavier on mobile
- the **HTML export** opened with a double click (`file://`) cannot load the game: it works inside an
  LMS or a web server
- **iOS Safari** has tight memory limits: small games, to be tested on the device

## Not planned

- **Leaderboards across learners**: SCORM only sees one learner at a time. They would need an
  external server or an LRS (see xAPI, [#8](https://github.com/canardu1/open-scorm-studio/issues/8)). They may come later, as an option.
