---
name: verify-chat-workflow
description: Check the FAQ chat session state model and its implementation whenever workflow transitions, cancellation, media, speech, feedback, or session cleanup changes.
---

# Verify the chat workflow

Run this check when changing `src/workflow.ts`, the state-changing paths in `src/client.ts`, or `formal/workflow.tla.ts`.

## Check

1. Read `src/workflow.ts` and compare its `transition` cases with `formal/workflow.tla.ts` actions.
2. Run `bun run check:formal` to model-check the session abstraction. Read every result with pstack's `/statechart` skill; it turns counterexamples into plain-language state paths and charts successful transitions.
3. For changes that touch runtime transitions, cancellation, microphone cleanup, transcript review, speech, or answer rendering, run `bun test test/workflow.test.ts test/server.test.ts`. Run `bun run check` before handoff.
4. If a check fails, decide whether the implementation or the intended workflow changed. For an intended change, update the TLA-ts model and relevant tests together, then rerun the checks. Do not suppress a counterexample by weakening an invariant without documenting the changed guarantee.

## What this check covers

At sync commit `d988a53`, the model corresponds to these code paths:

- Start, mode selection, topic/category, question and result selection: `transition` in `src/workflow.ts`.
- Media attachment, audio transcription, transcript confirmation and failure: the reducer cases in `src/workflow.ts` and upload/transcription handlers in `src/client.ts`.
- Answer generation, rating, text/audio output and ending a session: reducer cases in `src/workflow.ts`; request cancellation, rendering and speech cleanup in `src/client.ts`.
- Model invariants and liveness: `validState`, `closeChat`, `isDone` and `eventuallyDone` in `formal/workflow.tla.ts`.

The model abstracts text and FAQ content into finite booleans and models one session. It checks all 126 reachable states to depth 13. It checks that phases have required prior state, audio is reviewed before submission, and closing clears session state. The temporal property says a started session eventually reaches `done` under weak fairness: modeled user and service actions continue to occur. It does not prove browser or OS behavior, microphone permission, model answer quality, or that the app refines every abstract transition. Reducer, API and browser checks cover those implementation layers separately.

The formal command passed at `d988a53`; TLC reported 126 distinct states and no invariant or temporal violation. Two deliberate model mutations were also rejected: retaining question state on close violates `validState`, and making close return to `home` violates `eventuallyDone`. As a runtime smoke test, a scratch change that retained the prior `answer` in the ended `src/workflow.ts` state failed `test/workflow.test.ts`; restoring it returned the reducer tests and formal model to passing. Move the sync commit forward only after checking that the model still describes the runtime workflow and rerunning the checks above. See `docs/verification.md` for the workflow diagram and current assumptions. Use `/maintain-formal-verification-skill` when a changed workflow needs the verification brought back in sync.
