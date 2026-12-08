# Open SCORM Studio user guide

Open SCORM Studio builds block-based e-learning courses and exports them to SCORM 1.2, SCORM 2004 or HTML.
A course is a `.scormstudio` folder on your computer: you can copy it, put it in a cloud drive or in git.
The editor speaks English and Italian (*View → Interface Language*). [Italiano](guida.md)

## Installation

1. Download `Open-SCORM-Studio-<version>-universal.dmg` from the
   [Releases](https://github.com/canardu1/open-scorm-studio/releases) page (works on Apple Silicon and Intel Macs).
2. Open the .dmg and drag Open SCORM Studio to the Applications folder.
3. **First launch.** The app is not signed with an Apple certificate, so macOS blocks it the first time
   (“Apple could not verify…”). Close the warning, open *System Settings → Privacy & Security*,
   scroll down and click **Open Anyway** next to Open SCORM Studio. You only need to do this once.
   Alternatively, in Terminal: `xattr -dr com.apple.quarantine "/Applications/Open SCORM Studio.app"`.
4. When a new version comes out, the app shows a notice at startup with a download link.
   To update, replace the app (and repeat step 3): your courses are not affected.

## Your first course

- **New course** creates the course folder wherever you choose. **Open the sample course** opens a copy
  you can explore safely.
- Your work is saved automatically as you type. ⌘Z undoes, ⇧⌘Z redoes.
- The left column lists the lessons: drag them to reorder. In the middle are the blocks of the lesson:
  type directly inside the cards, drag them to move them, hold ⌥ to copy them.
- The **+** button between two blocks (or **/** in an empty text) opens the block picker.
- On the right you see the player preview on the selected block and, below, its properties.
  **Preview** (⌘P) opens it full screen.

## Blocks

| Block | What it is for |
|---|---|
| Text | Paragraphs with headings, bold, lists and links |
| Image | Image with alt text and caption, optionally different per language |
| Video | MP4 file, Vimeo or YouTube; poster, .vtt subtitles per language, “watch to the end” |
| Audio | Audio file with transcript, “listen to the end” |
| Callout | Note, tip or warning |
| Accordion, Tabs, Flashcards | Content to open or flip; can require opening all of it |
| Quiz | Single answer, multiple answers or true/false, with feedback and attempts |
| Final test | Question bank, random draw, pass threshold, attempts, “retry only the wrong answers” |
| Custom HTML | Your own code in an isolated frame; `OSS.complete()` and `OSS.score(0..1)` report to the LMS |

Final test questions can be imported from CSV (**Import from CSV…**): see the template
[docs/domande-esempio.csv](domande-esempio.csv) (columns `question; type; correct; answers…`, type is
`singola`, `multipla` or `vf`, correct is e.g. `1,3` or `V`/`F`).

## Languages and translations

- Course languages are managed in **Settings**. The menu at the top chooses the language you are editing:
  empty fields show the default-language text in grey.
- Lessons and blocks with missing texts carry a **“N to translate”** badge.
- The **Translations** tab puts the default language next to the one you are translating, text by text.
  **Export CSV…** creates a file for translators (one column per language, opens in Excel);
  **Import CSV…** reads it back: do not change the “id” column, empty cells never delete anything.
- The package contains a single course with all languages: learners choose the language (or get it from
  the LMS) and can switch midway without losing progress.

## Look and feel

The **Design** tab has four ready-made themes, colors, text and heading fonts, corner style, logo and
custom CSS, with a live preview. For a single block: type a **CSS class** in its properties and use it in
the CSS. “Embedded” fonts are copied into the package, so the course downloads nothing from the internet.

## LMS rules

In **Settings** you choose when the course counts as completed (all lessons, final test passed or both),
where the score comes from, the pass threshold, what to report when the learner fails, how often to save,
and after how many idle minutes time stops counting.

## Lessons in sequence

Below the title of each lesson:

- **Minimum time**: how many minutes of activity the lesson needs to be completed (0.5 = 30 seconds).
- **To move on**: *Right away*, or *After completing this lesson*. With the second, the following lessons
  stay locked until the learner has seen every block and spent the minimum time.

**Settings → Lessons in sequence** applies the second choice to every lesson.

For a video or audio that must be followed in full, tick **Complete only when watched to the end** in the
block: learners can't skip ahead and the lesson completes only when the video ends. No minimum time needed.

In the course, the **Next lesson** button fills up and says what is missing (“Next lesson in 25s”,
“Complete the activities (1/3)”, “Watch the video to the end (2:15 left)”). The editor preview shows the
same rules.

## Testing and exporting

- **Export → Start the SCORM test** opens the course as the LMS will see it and shows every call in real
  time. **Exit and resume** simulates a learner closing the course and coming back later. Rejected values
  are shown in red.
- **SCORM 2004** is the recommended choice; **SCORM 1.2** for older LMSs (saved state is limited to
  4,096 characters). **HTML** creates a website to open in the browser, even offline: progress is saved
  in that browser.
- Upload the .zip package to the LMS as it is.

## Known limitations

- YouTube and Vimeo do not allow preventing skipping ahead; in the HTML export opened by double-click
  YouTube may not play (inside an LMS it works).
- macOS only for now. Windows and Linux are on the
  [roadmap](https://github.com/canardu1/open-scorm-studio/issues?q=label%3Aroadmap).
