# Open SCORM Studio

**English** · [Italiano](README.it.md)

An open source (GPLv3) desktop app for building block-based SCORM courses, native on the Mac.
A free alternative to tools like Articulate Rise: no subscription, no account, no mandatory cloud.
The editor is available in English and Italian.

[![Open SCORM Studio in 30 seconds](docs/media/open-scorm-studio-promo.gif)](docs/media/open-scorm-studio-promo.mp4)

**[▶ Watch the 30-second video, with sound](docs/media/open-scorm-studio-promo.mp4)**

> Status: **1.0**. User guide: [docs/guide.md](docs/guide.md).

## Download

The macOS app (Apple Silicon and Intel) and the sample courses are on the
[Releases](https://github.com/canardu1/open-scorm-studio/releases) page.

The app is **not signed by Apple**. The first time you open it macOS blocks it: close the warning,
open *System Settings → Privacy & Security*, scroll down and click **Open Anyway** next to Open SCORM Studio.
You only need to do this once (and again after each update). Alternatively, in Terminal:

```sh
xattr -dr com.apple.quarantine "/Applications/Open SCORM Studio.app"
```

Ideas and votes: [roadmap issues](https://github.com/canardu1/open-scorm-studio/issues?q=label%3Aroadmap) (vote with 👍).

## Features

- Block editor: draggable lessons, rich text right inside the cards, “/” to add a block,
  undo/redo for everything, autosave, desktop and mobile preview with the real player
- Eleven blocks: Text, Image, Video (MP4, Vimeo, YouTube), Audio with transcript, Callout,
  Accordion, Tabs, Flashcards, Quiz (single, multiple, true/false), Final test, Custom HTML
- Final test with random question draw, pass threshold, attempts, “retry only the wrong answers”
  and question import from CSV
- Many languages in a single package: learners pick a language and can switch without losing progress
- Translations tab with languages side by side, missing texts flagged, CSV for translators, subtitles per language
- Design tab: themes, colors, embedded fonts, logo, custom CSS for the course and for single blocks
- Export to SCORM 1.2, SCORM 2004 (4th edition) and HTML (progress saved in the browser, works offline)
- Built-in SCORM test with a fake LMS that shows every call in real time
- Full control over what goes to the LMS: completion, weighted score, pass threshold, failed or
  incomplete, `cmi.interactions`
- Active time tracking and minimum time per lesson; lessons in sequence (move on only after completing
  the current one), with a “Next lesson” button that shows what is missing: time left, activities, video to finish
- Compressed state that fits the 4,096 characters of SCORM 1.2
- Projects are folders of JSON files: readable and easy to version with git

## Roadmap

Planned for the next versions. There are no dates yet: the order follows the votes, so give a 👍
to the [issue](https://github.com/canardu1/open-scorm-studio/issues?q=label%3Aroadmap) of the features you want most.
New ideas are welcome as issues.

- [ ] Windows and Linux builds ([#1](https://github.com/canardu1/open-scorm-studio/issues/1))
- [ ] Automatic subtitles, generated locally with Whisper ([#2](https://github.com/canardu1/open-scorm-studio/issues/2))
- [ ] Course and lesson templates, saved blocks ([#3](https://github.com/canardu1/open-scorm-studio/issues/3))
- [ ] Question import from GIFT and Excel; lesson drafts from PDF and PowerPoint ([#4](https://github.com/canardu1/open-scorm-studio/issues/4))
- [ ] New interactive blocks: hotspots on images, drag and drop, branching scenarios ([#5](https://github.com/canardu1/open-scorm-studio/issues/5))
- [ ] Scene block: free positioning, states, simple triggers and entrance animations ([#6](https://github.com/canardu1/open-scorm-studio/issues/6))
- [ ] Accessibility report before export ([#7](https://github.com/canardu1/open-scorm-studio/issues/7))
- [ ] xAPI and cmi5 export ([#8](https://github.com/canardu1/open-scorm-studio/issues/8))
- [ ] Optional AI assistant (questions, translations, drafts from a video) ([#9](https://github.com/canardu1/open-scorm-studio/issues/9))
- [ ] 360° video ([#10](https://github.com/canardu1/open-scorm-studio/issues/10))
- [ ] Video with random checkpoint questions ([#11](https://github.com/canardu1/open-scorm-studio/issues/11))

### Gamification

Game elements, in four steps. Everything works inside a normal SCORM package, with no server.
Details and technical notes: [docs/gamification.md](docs/gamification.md).

- [ ] **Points, badges, levels**: XP for blocks and answers, badges with simple rules (also as SCORM 2004 objectives), levels with a progress bar, end-of-course recap
- [ ] **Game mechanics in the blocks**: timed quiz and lives in the final test, quiz show, memory, crossword, word search, hangman, branching scenarios with points, “escape room” lessons
- [ ] **Story and map**: course map with lessons as levels, guide character, story frames between lessons
- [ ] **Web games, including Godot**: a block that runs an HTML5 game (Godot, Unity, Construct, Phaser…) and lets it report completion, score and answers to the LMS, with a ready-made Godot addon

Not planned for now: leaderboards across learners (SCORM sees one learner at a time; they would need a server or xAPI).

## For developers

Requires Node.js 22.12 or later.

```sh
npm install
npm start                # build editor and player, open the app
npm test                 # build the player and run all tests (including the player in a simulated browser)
npm run export:example   # export the sample courses to out/ (SCORM 1.2, 2004, HTML)
npm run test:ui          # open the real app, drive it with a script, check the saved files
npm run dist:mac         # build the macOS app in dist/
```

| Folder | Contents |
| --- | --- |
| `src/app/` | Electron main process: windows, menu, `rq://` protocol, IPC |
| `src/editor/` | editor UI (Preact, TipTap) and the undo/redo model |
| `src/core/` | project format, validation, migrations, load and save |
| `src/blocks/` | one module per block type and the two registries |
| `src/player/` | the player shipped in packages: engine, SCORM client, state, active time, UI |
| `src/export/` | manifest, ZIP, package creation |
| `src/fake-lms/` | fake SCORM 1.2 and 2004 LMS |
| `src/shared/` | languages, themes and editor UI strings (`strings-en/`) |
| `examples/` | it/en sample courses: `sicurezza-base` and `catalogo-completo` (all blocks) |
| `docs/` | design documents (in Italian), roadmap, format, decisions |

Editor UI strings are written in Italian in the code and translated with `_()`
(`src/shared/ui-i18n.js`); `test/ui-strings.test.js` fails if an English translation is missing.
Developer documentation is in Italian: [roadmap](docs/roadmap.md) · [format](docs/formato-progetto.md) ·
[blocks](docs/blocchi.md) · [decisions](docs/decisioni.md) · [releasing](docs/rilascio.md).

## Author

Open SCORM Studio is made by **Carlo Anardu** of [Atlas Tech](https://www.atlastech.it/),
who builds Moodle platforms, plugins and e-learning projects in Italy.
Need help with a SCORM course, a Moodle site or a custom plugin?
[Get in touch](https://www.atlastech.it/sviluppo-plugin-moodle.html).

## License

The editor is licensed under the [GPLv3](LICENSE). The player and the generated files carry an
[output exception](LICENSE-output-exception): exported courses belong to their author and can be
distributed under any license.
