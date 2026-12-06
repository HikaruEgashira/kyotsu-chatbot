# Usability Testing

Five requested Luna 6 high browser-testing rounds were completed. Later rounds continued after the five-round target because they exposed answer-fidelity and integrated-composer issues.

| Round | Observation | Change and verification |
|---|---|---|
| 1 | English mode left much of the page in Japanese; a broad query showed neighboring FAQs; feedback implied comments were recorded. | Locale coverage and exact-first search were expanded; feedback became a non-persistent rating. Later browser passes verified the English sample and feedback flow. A dedicated browser retest of the original broad query was not recorded. |
| 2 | Speech could start without an explicit user action; copy and labels repeated; audio input needed transcript correction before submission. | Speech now requires a user action; repeated copy was removed; audio produces an editable transcript that must be sent explicitly. Later browser checks covered the corrected transcript and manual playback. Headless Chrome could not grant microphone capture permission. |
| 3 | Narrow layouts, media attachment, focus visibility, and the design-token stylesheet needed work. | 320px and 390px layouts were checked; image/audio input, transcript editing, keyboard focus, HTTPS source validation, and the DADS stylesheet route were rechecked. |
| 4 | Ending a conversation during generation could allow a late response to return; ending with media or speech could leave stale state. | Cancellation now clears pending work, media, transcript, and audio. A hard-reloaded browser check confirmed that the ended conversation stayed cleared. |
| 5 | English UI could display a Japanese FAQ as an invented translation; model trials changed place names. | FAQ language is derived conservatively from the text. Mixed, unknown, or mismatched language returns the exact source FAQ without calling LFM3; source-language speech metadata is explicit. Browser checks verified JA/EN fallback and links. |

## Follow-up rounds

- Ten synthetic cross-language trials showed proper-name/date changes in all ten LFM3 translations. This led to the exact-source fallback instead of free-form FAQ translation.
- Registration under English UI was retested with a Japanese FAQ; the current bundle classifies it as Japanese and returns the original answer. Mixed-language content is classified as unknown.
- The integrated composer was checked at 320px with its attachment disclosure both closed and open. Image, audio, recording, removal, language, and send controls remain inside one bordered field. Keyboard order and visible focus were checked; changing language preserves typed text; image+audio keeps the image while exposing an editable audio transcript.
- Manual TTS was checked for `audio.lang` and localized accessible labels. End-chat clears the generated answer and audio controls.

The automated harness cannot grant microphone permission, so a physical recording was not validated. Synthetic keyboard injection did not confirm newline insertion, though Enter-to-send and Shift+Enter handling were implemented. Raw CDP Enter events did not open the native `<summary>` disclosure, while Space did; without browser-level keyboard automation this does not establish whether native Enter activation is broken. These are the remaining browser-harness limits.
