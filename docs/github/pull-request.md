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
| `src/contract.d.ts` | declares `formatDurationTooLong` |
| `src/contract.test.js` | adds regression tests R1–R7 (Issue #2) |
| `scripts/practice13-cases.mjs` | new: runs the Task 04 cases and prints the exact message a user sees |
| `docs/evidence/*` | raw test output, before/after case runs, sensitivity run |
| `docs/screenshots/*` | before/after of the validation message |
| `docs/ui-harness/index.html` | static page that renders the real `contract.js` result card, used to take the screenshots |

**Not touched:** `src/availability.js` (booking rules), `src/fixtures.js` (fictional bookings),
`src/App.tsx` (the UI already renders `result.message` verbatim, so no UI change was needed).

New behaviour for 121 minutes:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes — you entered 121, which is
1 minute over the limit. Shorten the request to 120 minutes or book two shorter slots.
```

## Before / after

![before and after](../screenshots/03-before-after-compare.png)

Full-page captures: [`docs/screenshots/01-before-121-full.png`](../screenshots/01-before-121-full.png),
[`docs/screenshots/02-after-121-full.png`](../screenshots/02-after-121-full.png).
Both were taken from `docs/ui-harness/index.html`, which imports the real `src/contract.js`,
`src/fixtures.js` and `src/index.css`. The React layer is not bundled in them, because the
offline sandbox used for this practice could not install Vite — the message itself comes from
the production code path, not from a mock-up.

## Test evidence

```
$ npm test            # baseline main (f4432c2)
# tests 84   # pass 84   # fail 0

$ npm test            # this branch
# tests 91   # pass 91   # fail 0
```

```
$ node scripts/practice13-cases.mjs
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
C11 bookings unchanged after all checks (AC5)                   PASS
```

**Sensitivity check.** The new tests were also run against the baseline `contract.js`:
R1, R2 and R3 fail there (`docs/evidence/04-sensitivity-new-tests-vs-baseline.txt`). They
detect the missing fix rather than passing vacuously.

## Risks

| Risk | Assessment |
|---|---|
| A consumer compares the message to the old literal string | `MESSAGES.DURATION_TOO_LONG` is unchanged and still exported; only the message returned for an over-limit *request* differs. The low-code copy of the contract (practice #12) keeps the old text — noted in the review thread, not fixed here. |
| Wording drift between layers | `src/explain.js` still says "Bookings may not be longer than 120 minutes." for `TOO_LONG`. Deliberately out of scope for #1; raised as a follow-up. |
| Longer message breaks the layout | Checked at 1280px and in the full-page screenshot; the result card wraps. Not checked on a 375px viewport — the reviewer asked about this, see the thread. |
| Regression in booking decisions | None expected: `availability.js` is untouched and R7 plus C11 assert the bookings are not mutated. |

## Checks

- [x] `npm test` passes (91/91)
- [x] diff limited to the validation message plus its tests and evidence
- [x] no secrets, no `.env`, no generated files committed
- [x] booking rules and fictional data unchanged
- [ ] `npm run typecheck` / `lint` / `build` — **not run**: the sandbox used for this practice has
      no network access, so `npm install` could not fetch Vite, ESLint or TypeScript. The test
      suite runs on the bare Node test runner and needs no dependencies. To be re-run locally
      before this is treated as release-ready.

Review requested — please check the wording against AC6 and the boundary cases around 120.
