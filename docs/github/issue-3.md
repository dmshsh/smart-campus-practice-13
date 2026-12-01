# Issue #3 — Two different texts for the same "over 120 minutes" rule

**Type:** tech debt / UX consistency
**Labels:** `validation`, `ac6`, `follow-up`, `practice-13`
**Owner:** @dmshsh
**Opened from:** the review of the pull request for #1 and #2 (human comment C3, AI test
review finding T5). Deliberately not fixed there — it would have widened a diff that was
supposed to stay on the validation message.

## Problem

Two layers describe the same rule in different words.

`src/contract.js` (after #1):

```
Duration must be at most 120 minutes — you entered 121, which is 1 minute over the limit.
Shorten the request to 120 minutes or split it into shorter bookings.
```

`src/explain.js:26`:

```js
TOO_LONG: `Bookings may not be longer than ${MAX_DURATION_MIN} minutes.`,
```

Two things make this worth a separate issue rather than a quick edit:

1. **A test pins the old wording.** `src/explain.test.js:58-62` asserts
   `/longer than 120 minutes/`, so changing the text in `explain.js` turns that test red —
   which is the test doing its job, but it means the change is not a one-liner.
2. **That branch is currently unreachable from the UI.** The explanation panel renders only
   when `result.kind === 'decision'` (`src/App.tsx:146`), and an over-limit request returns
   `kind: 'validation'` from `contract.js`. `validateRequest` also returns before
   `checkAvailability` could ever produce `TOO_LONG` (`src/availability.js:7`). So the explain
   layer's `TOO_LONG` text has no live path today, and the test covers a dead branch.

## Decide, then implement

The first job is the decision, not the code:

- **Option A — share one source of truth.** `explain.js` imports the formatter (or a shared
  short form) from `contract.js`, and `explain.test.js` asserts against that constant instead
  of a literal. Keeps the branch alive in case a future rule change routes `TOO_LONG` through
  the booking rules again.
- **Option B — remove the dead branch.** Drop `TOO_LONG` from `REASON_MEANING` and from
  `REASON_CODES`, and delete the test that covers it. Smaller surface, but the explanation
  layer then silently cannot handle that reason if it ever becomes reachable.

Option A is the safer default; B is justified only if the project decides that validation is
permanently the only place the 120-minute rule is enforced.

## Acceptance criteria

- **AC3.1** Exactly one place in the codebase defines the user-facing wording for the
  120-minute rule, or the two places provably derive from the same constant.
- **AC3.2** No test asserts a literal that contradicts the live message.
- **AC3.3** If the branch is kept, a test shows it is reachable or documents why it is kept
  despite not being; if it is removed, `REASON_CODES` and the explain tests are updated together.
- **AC3.4** `src/availability.js` and `src/fixtures.js` stay unchanged; no booking decision
  changes (AC5).
- **AC3.5** The full suite passes.
