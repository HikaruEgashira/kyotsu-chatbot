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

## Final browser pass

Five requested rounds and five follow-up browser passes are recorded here (10 passes total). The follow-ups covered cross-locale FAQ registration, the integrated media composer, imported dataset navigation and source attribution, English date/mobile scroll behavior, and the final desktop answer flow.

- At 1280×900, the home hierarchy and category layout fit without horizontal overflow. Browsing `マイナンバー（個人番号）について` exposed 13 questions. Selecting `マイナンバーはいつどのように通知され、いつから使うのですか。` produced an LFM3 answer, the original FAQ source link (`https://www.digital.go.jp/policies/mynumber_faq_02`), and its update date. The original answer and source remained available together.
- The English source-date format and 320px long-answer document scrolling were rechecked against the same bundle: dates use English formatting in the English UI; at 320px the document scrolls without a nested conversation scroller or horizontal overflow.
- The first final-pass request reached the model endpoint without its local API key and displayed the model error. After the local preview was restarted with its configured key, the same question produced the answer and source successfully. No external model endpoint was used.

The automated harness cannot grant microphone permission, so a physical recording was not validated. Synthetic keyboard injection did not confirm newline insertion, though Enter-to-send and Shift+Enter handling were implemented. Space activation of the current media-disclosure button worked; raw CDP Enter activation remained inconclusive, so browser-level keyboard automation is still needed to establish Enter activation. These are the remaining browser-harness limits.

## Suggested-question round

One Luna 6 high round tested the age/prefecture suggestions with three personas (a 70-year-old caring for a parent, a parent of a child under 18, an adult in Osaka) at 1280px, 390px and 320px.

| Observation | Change |
|---|---|
| The default list showed the same question twice. | Suggestions are deduplicated by normalized question text. |
| Age 18–64 with Osaka ranked an elderly-care question first. | Age relevance now outranks the broad municipality match. |
| English UI left suggested questions in Japanese without explanation. | Each suggestion carries its source `lang`, and the English UI states that questions appear in their source language. |

Worked as expected: collapsed settings, per-age ordering, persistence after reload, a clear message when the position is unavailable, no horizontal overflow, and the on-device privacy wording. Geolocation grant could not be exercised in the headless browser.
