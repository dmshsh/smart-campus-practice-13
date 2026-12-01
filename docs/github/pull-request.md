# PR — fix(validation): explain how far over the limit a duration is

**Base:** `main` ← **Head:** `fix/duration-feedback`
**Closes #1** · **Closes #2**

## Problem

AC2 rejects any duration over 120 minutes, but the feedback was a single sentence that only
repeated the rule:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes.
```

A student who typed `121` saw the same text as one who typed `600`: nothing about what they
entered, how far over they were, or what to do instead. That is the AC6 gap this PR closes.
#2 adds the regression tests, because the existing `T5` case only asserted the reason code,
so the wording could be reverted without a single test turning red.

## What changed

| File | Change |
|---|---|
| `src/contract.js` | `invalid()` now takes an optional message; new exported `formatDurationTooLong(durationMin)` builds the detailed text; the `duration > MAX_DURATION_MIN` branch uses it |
| `package.json` | adds `npm run test:cases` so the evidence script is runnable |
| `src/contract.d.ts` | declares `formatDurationTooLong` |
| `src/contract.test.js` | adds regression tests R1–R11 (Issue #2) |
| `scripts/practice13-cases.mjs` | new: runs the Task 04 cases and prints the exact message a user sees |
| `docs/evidence/*` | raw test output, before/after case runs, sensitivity run |
| `docs/screenshots/*` | before/after of the validation message |
| `docs/ui-harness/index.html` | static page that renders the real `contract.js` result card, used to take the screenshots |

**Not touched:** `src/availability.js` (booking rules), `src/fixtures.js` (fictional bookings),
`src/App.tsx` (the UI already renders `result.message` verbatim, so no UI change was needed).

New behaviour for 121 minutes:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes — you entered 121, which is
1 minute over the limit. Shorten the request to 120 minutes or split it into shorter bookings.
```

## Before / after

![before and after](https://raw.githubusercontent.com/dmshsh/smart-campus-practice-13/309bb95cd13c9e16ccdb5b9b10d76ae444d1776e/docs/screenshots/03-before-after-compare.png)

Full-page captures: [`01-before-121-full.png`](https://github.com/dmshsh/smart-campus-practice-13/blob/309bb95cd13c9e16ccdb5b9b10d76ae444d1776e/docs/screenshots/01-before-121-full.png),
[`02-after-121-full.png`](https://github.com/dmshsh/smart-campus-practice-13/blob/309bb95cd13c9e16ccdb5b9b10d76ae444d1776e/docs/screenshots/02-after-121-full.png),
and the 375px check [`04-after-121-mobile-375.png`](https://github.com/dmshsh/smart-campus-practice-13/blob/309bb95cd13c9e16ccdb5b9b10d76ae444d1776e/docs/screenshots/04-after-121-mobile-375.png).
Both were taken from `docs/ui-harness/index.html`, which imports the real `src/contract.js`,
`src/fixtures.js` and `src/index.css`. The React layer is not bundled in them, because the
offline sandbox used for this practice could not install Vite — the message itself comes from
the production code path, not from a mock-up.

## Test evidence

```
$ npm test            # baseline main (f4432c2)
# tests 84   # pass 84   # fail 0

$ npm test            # this branch, after review round 2
# tests 95   # pass 95   # fail 0
```

```
$ npm run test:cases
C1  duration 0                         DURATION_NOT_POSITIVE    PASS
C2  duration 120 on a free slot        OK                       PASS
C3  duration 121                       DURATION_TOO_LONG        PASS
C4  duration 145 (plural)              DURATION_TOO_LONG        PASS
C5  overlap 10:30 + 30                 OVERLAP                  PASS
C6  blocked room                       ROOM_BLOCKED             PASS
C7  adjacent 11:00 + 60                OK                       PASS
C8  adjacent 12:00 + 60                OK                       PASS
C9  past start 07:00                   START_IN_PAST            PASS
C10 invalid duration "abc"             INVALID_DURATION         PASS
C11 duration "121" as text, as the UI sends it  DURATION_TOO_LONG  PASS
C12 bookings unchanged after all checks (AC5)                      PASS
```

Each case asserts both the reason code and a fragment of the message, so the script fails if
the wording regresses (it reports 3 failures against the baseline commit).

**Sensitivity check.** The new tests were run against the baseline `contract.js`: R1, R2 and
R3 fail there, and so do cases C3, C4 and C11 of the script
(`docs/evidence/06-sensitivity-vs-baseline.txt`). R1–R3 are the regression guards; R4–R11 are
boundary and guard tests and are not claimed to fail on revert.

## Risks

| Risk | Assessment |
|---|---|
| A consumer compares the message to the old literal string | `MESSAGES.DURATION_TOO_LONG` is unchanged and still exported; only the message returned for an over-limit *request* differs. The low-code copy of the contract (practice #12) keeps the old text — noted in the review thread, not fixed here. |
| A very large duration reaches the user as exponent notation | Found by the AI security review (S3) and fixed: the guard is now `Number.isSafeInteger`, so `1e21` falls back to the generic text. Pinned by R8. |
| The suggested next step is wrong for large over-limits | Found by the human review (C1) and fixed: the wording no longer promises that two slots are enough. |
| Wording drift between layers | `src/explain.js` still says "Bookings may not be longer than 120 minutes." for `TOO_LONG`. Deliberately out of scope for #1; raised as a follow-up. |
| Longer message breaks the layout | Checked at 1280px and at 375px: no horizontal scrolling, result card 343px wide inside a 375px viewport (`docs/screenshots/04-after-121-mobile-375.png`). Message length is bounded by R9 (≤ 280 chars). |
| Regression in booking decisions | None expected: `availability.js` is untouched and R7 plus C11 assert the bookings are not mutated. |

## Checks

- [x] `npm test` passes (91/91)
- [x] diff limited to the validation message plus its tests and evidence
- [x] no secrets, no `.env`, no generated files committed
- [x] booking rules and fictional data unchanged
- [x] `npm run typecheck` / `lint` / `build` — **run locally by the author after the merge and
      reported as passing.** They could not be run in the environment used to prepare this
      branch, which has no network access, so `npm install` could not fetch Vite, ESLint or
      TypeScript there; the raw output of the local run is not captured in this repository.
      Recorded as the author's report rather than as committed evidence.

## Review

Two rounds, both recorded in the thread below: a written human review against the acceptance
criteria, and a three-role AI review (security, performance, tests) in read-only mode whose
every finding was independently reproduced before being accepted. Six findings led to code
changes; the rest are recorded with their classification.

Known gap, stated plainly: the author and the reviewer are the same person for this
submission, so there is no independent approval on this PR.
