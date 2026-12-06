# Workflow verification

`formal/workflow.tla.ts` is the finite-state contract for one chat session. It abstracts text values and FAQ contents into booleans so the complete state graph remains small. Its phases follow the browser transitions in `src/workflow.ts` and the transcript, result, generation, and close paths in `src/client.ts`.

The model checks these safety rules in every reachable state:

- A question list always follows a selected topic.
- Audio transcription starts only with audio attached.
- Audio is removed before transcript review, and an audio-derived query is not submitted until confirmed.
- Image attachment is retained through the question flow and cleared when the session closes.
- Search results, no-answer states, and generated answers require a question.
- Speech output and ratings require a generated answer; closing clears question, answer, category, media, transcript, rating, and speech state.

```mermaid
stateDiagram-v2
  [*] --> home
  home --> welcome: start
  welcome --> topics: choose topic
  topics --> questions: choose category
  questions --> generating: choose FAQ
  welcome --> transcribing: attach and submit audio
  transcribing --> transcriptReview: transcription succeeds
  transcribing --> failed: transcription fails
  transcriptReview --> welcome: confirm editable text
  welcome --> results: submit matching question
  welcome --> noAnswer: no FAQ matches
  results --> generating: choose FAQ
  generating --> answer: local answer returned
  generating --> failed: local answer fails
  answer --> feedback: rate answer
  welcome --> done: close
  topics --> done: close
  questions --> done: close
  transcribing --> done: close
  transcriptReview --> done: close
  results --> done: close
  generating --> done: close
  answer --> done: close
  feedback --> done: close
  noAnswer --> done: close
  failed --> done: close
  done --> [*]
```

It also checks that a started session eventually reaches `done` **under weak fairness for the modeled user and service actions**. This is a conditional liveness result: it excludes a user abandoning the page indefinitely, a browser or operating system stopping execution, and external model or hardware failures beyond the explicit `failed` transition. No finite model can guarantee progress while its participant takes no actions.

Run `bun run check:formal` to transpile with tla-ts and explore the model with TLC. At this revision, TLC explored 126 distinct states (depth 13) and found no invariant or temporal violation. Two broken variants confirmed that the checks can fail: retaining question state on close violates `validState`; changing close to return to `home` instead of `done` violates `eventuallyDone`. The model does not prove the LFM3 answer is accurate, verify browser/OS behavior, or prove the implementation refines every modeled step; reducer and API behavior have separate tests.

## pstack statechart audit

The `/statechart` skill was run against a direct TLA+ transcription of the finite workflow abstraction in `formal/workflow.tla.ts`. TLC reached the same 126 states and checked `TypeOK`, `StateInvariant`, `NoDeadlock`, and `EventuallyDone` without violations. The user-facing chart groups 16 states into 27 arrows. The view omits 119 redundant steps, including repeated close actions after showing one representative path; 54 additional steps do not change a chart label. This chart is a readable projection, while the checked TypeScript model remains the project source of truth.
