# Practice #13 — Team workflow and collaboration

**Student:** Amangeldy Dinmukhammed (24B031640)
**Course:** AI-Driven Software Engineering, KBTU — class on Tuesday, 16:00
**Date:** 1 December 2026
**Project:** Smart Campus Room Availability Checker, carried over from practices #06–#12
**AI tool:** Claude (Anthropic), model Claude Opus 5, used through the Claude desktop app

| What | Link |
|---|---|
| This repository | https://github.com/dmshsh/smart-campus-practice-13 |
| Previous practice repository | https://github.com/dmshsh/smart-campus-practice-12 |
| Live demo of the parent project | https://smart-campus-room-av-8z3b.bolt.host |
| Source of the parent project | https://bolt.new/~/sb1-nnrnvsjg |
| Issue #1 — validation feedback | https://github.com/dmshsh/smart-campus-practice-13/issues/1 |
| Issue #2 — regression test | https://github.com/dmshsh/smart-campus-practice-13/issues/2 |
| Issue #3 — follow-up, opened from the review | https://github.com/dmshsh/smart-campus-practice-13/issues/3 |
| Pull request | https://github.com/dmshsh/smart-campus-practice-13/pull/4 |

The team change for this practice, as set by the task: **improve the validation message for a
121-minute request**, without altering booking decisions or existing booking data.

---

## Evidence matrix

| Issue | Branch | Commits | Pull request | Reviewer | Test result |
|---|---|---|---|---|---|
| #1 improve feedback for duration > 120 | `fix/duration-feedback` | `fd3e1fe` (fix), `01c381e` (review changes) | #4 | @dmshsh (author-review, see the gate note) + three AI reviewer roles | 95/95 pass; R1–R3 fail on the baseline |
| #2 regression test for 121 minutes | `fix/duration-feedback` | `fcaf09a` (tests), `01c381e` (rewrite after review) | #4 | same | same |
| #3 wording drift in `explain.js` | — | — | opened from the review, not implemented | — | — |

Team: Amangeldy Dinmukhammed — author of the change and of the tests, and the written review
pass — and Ruslan Alpenov, listed as the group's second member in the role of reviewer. There
is no commit, review or comment from Ruslan in this repository, so the independent-approval
gate is recorded throughout this report as **not satisfied**; the written review in the pull
request thread is the author's own.

| Reference | Value |
|---|---|
| Baseline commit | `f4432c2` — `chore: baseline import of Smart Campus Room Availability Checker` |
| Branch head before review | `fcaf09a` |
| Branch head after review | `01c381e` |
| Merge commit | `3178d79` — `Merge pull request #4 from dmshsh/fix/duration-feedback` |
| Baseline test result | 84 passing, 0 failing |
| Final test result | 95 passing, 0 failing |

---

## Task 01 — Create the repository

Imported the final code-based Smart Campus project into a new public repository and froze it as
a baseline before touching anything:

- `README.md` with setup and test instructions, including the fact that `npm test` runs on the
  bare Node test runner and needs no dependencies.
- `.gitignore` extended beyond the Bolt default with `.env*`, `*.pem`, `*.key`, `secrets/`,
  `coverage/`, `build/`, `.cache/`. Verified that the baseline commit contains **35 files**, no
  `node_modules`, no `.env`, and no key material; a grep for `apiKey|secret|token|password`
  across `src`, `scripts` and `index.html` returns nothing.
- Baseline commit: **`f4432c2`**. Baseline test run recorded in
  `docs/evidence/01-baseline-test.txt`: **84 passing, 0 failing**.

## Task 02 — Create and triage issues

| Issue | Title | Labels | Owner | Link |
|---|---|---|---|---|
| #1 | Improve the feedback for a duration longer than 120 minutes | `bug`, `validation`, `ac6`, `practice-13` | @dmshsh | blocks #2 |
| #2 | Add a regression test for a 121-minute request | `test`, `regression`, `practice-13` | @dmshsh | depends on #1 |

Both carry current behaviour, expected behaviour, numbered acceptance criteria (AC1.1–AC1.6 and
AC2.1–AC2.8), an explicit out-of-scope section and reproduction steps. Full bodies in
`docs/github/issue-1.md` and `issue-2.md`. Issue #3 was opened later, from the review.

Scope was kept small on purpose: #1 changes one message, #2 changes only tests.

## Task 03 — Branch and implement

Branch `fix/duration-feedback`, created from the baseline. Nothing was pushed to `main`.

Before:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes.
```

After:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes — you entered 121, which is
1 minute over the limit. Shorten the request to 120 minutes or split it into shorter bookings.
```

The change lives in `src/contract.js`: a new exported `formatDurationTooLong(durationMin)` and
one call site. `src/App.tsx` already renders `result.message` verbatim, so no UI change was
needed. `src/availability.js` and `src/fixtures.js` were not touched —
`git diff --stat main...fix/duration-feedback -- src/availability.js src/fixtures.js` is empty.

Commits reference their issues (`Refs #1`, `Refs #2`).

## Task 04 — Add and run tests

Baseline first, then the branch. Raw output in `docs/evidence/`.

| # | Case | Expected | Observed | Result |
|---|---|---|---|---|
| C1 | duration 0 | `DURATION_NOT_POSITIVE`, "greater than 0" | as expected | pass |
| C2 | duration 120 on a free slot (11:00 + 120) | `OK` | as expected | pass |
| C3 | duration 121 | `DURATION_TOO_LONG`, "you entered 121, which is 1 minute over the limit" | as expected | pass |
| C4 | duration 145 (plural) | `DURATION_TOO_LONG`, "25 minutes over the limit" | as expected | pass |
| C5 | overlap 10:30 + 30 against 10:00–11:00 | `OVERLAP` | as expected | pass |
| C6 | blocked room 09:00 + 30 | `ROOM_BLOCKED` | as expected | pass |
| C7 | adjacent 11:00 + 60, touches 11:00 end | `OK` | as expected | pass |
| C8 | adjacent 12:00 + 60, touches 13:00 start | `OK` | as expected | pass |
| C9 | past start 07:00, clock is 08:00 | `START_IN_PAST` | as expected | pass |
| C10 | duration "abc" | `INVALID_DURATION` | as expected | pass |
| C11 | duration "121" as text, as the UI sends it | `DURATION_TOO_LONG` + same message as C3 | as expected | pass |
| C12 | bookings unchanged after all checks (AC5) | unchanged | unchanged | pass |

Suite: **84/84 at the baseline → 95/95 on the branch.**

**Sensitivity.** A passing test proves nothing unless it can fail. The new tests were run
against the baseline `contract.js`: R1, R2 and R3 fail there, and the case script fails on C3,
C4 and C11 (`docs/evidence/06-sensitivity-vs-baseline.txt`). R4–R11 are boundary and guard
tests and are **not** claimed to fail on revert — that distinction is written into the test
file itself, after the AI review pointed out that the original comment overclaimed.

**`npm run typecheck`, `npm run lint`, `npm run build`:** these could not run in the
environment used to prepare the branch, which has no network access, so `npm install` could
not fetch TypeScript, ESLint or Vite there. The author ran all three locally after the merge
and reported them passing. The raw output is not committed, so this report states it as the
author's local run rather than as evidence in the repository — the distinction matters,
because every other number in this report can be re-derived from a file in `docs/evidence/`.

## Task 05 — Open a pull request

PR #4, `fix/duration-feedback` → `main`, closing #1 and #2. The description carries the
problem, a table of changed files, the before/after message, the test evidence, the sensitivity
result and a risk table. Full text in `docs/github/pull-request.md`.

Before/after screenshots: `docs/screenshots/03-before-after-compare.png` (side by side),
`01-before-121-full.png`, `02-after-121-full.png`, and `04-after-121-mobile-375.png` for the
375px check. They were taken from `docs/ui-harness/index.html`, a static page that imports the
real `src/contract.js`, `src/fixtures.js` and `src/index.css`; the React layer is not bundled
in them because Vite could not be installed offline. The message in the screenshots comes from
the production code path, and the page says so on screen.

## Task 06 — Human code review

Reviewer read the diff against the linked acceptance criteria and left five comments — one
`request changes`, two questions, two nits (`docs/github/review/01-human-review.md`). The
substantive one:

> **C1** — `or book two shorter slots.` is correct for 121 minutes and false for 600, which is
> 480 minutes over and needs five slots. A next step that does not work is worse than none.

The author reproduced it, changed the wording, answered C2 with a measurement at 375px rather
than an assurance, and tracked C3 as issue #3 instead of widening the diff
(`docs/github/review/03-author-responses.md`).

**Gate note, stated plainly:** the author and the reviewer are the same person for this
submission, so this is a written self-review, not an independent approval. GitHub does not let
a PR author approve their own pull request, so there is no "Approved" badge on #4 and none is
claimed. The decision and its justification are in `docs/github/review/04-review-decision.md`.

## Task 07 — Simulated AI-agent review

Three read-only reviewer agents — **security**, **performance**, **tests** — each given the
diff and read access to the repository, none with write access. 19 findings with file and line
evidence and severity. Every one was re-checked by running the code before it was accepted:

| | Security | Performance | Tests |
|---|---|---|---|
| findings | 3 | 5 | 11 |
| confirmed | 3 | 4 | 11 |
| confirmed in conclusion, figures not reproduced | — | 1 | 1 |
| unsupported | 0 | 0 | 0 |
| led to a code change | 1 | 2 | 8 (+1 partly) |

Two findings mattered more than the rest, and both were about the tests written for Issue #2:

- **T2** — the AC5 test passed a frozen copy of the bookings into `checkRoom` and then asserted
  on the module-level array the call never received; and the over-limit path returns before
  `checkAvailability` runs, so no bookings array is read at all. The test could not fail.
  Proven with a `Proxy` that throws on any read: it never threw.
- **T1** — three of the seven new tests still passed with the fix reverted, while the comment
  above them claimed the block guarded the fix.

Where an agent gave a measurement, it was re-measured rather than copied. In two cases the
numbers differed from the agent's (a microbenchmark and a character count), so the agent's
figures are not repeated as fact anywhere in this report. Full log, with each finding's
classification: `docs/github/review/02-ai-review.md`.

## Task 08 — Background-agent task design

`docs/agent-task-issue-2.md` defines a bounded, hypothetical background-agent task for Issue
#2: the two files it may write, the eight commands it may run, a 15-minute and 20-call ceiling,
an ephemeral container with no network except its own branch push, and an explicit prohibition
on secrets, production access, deployment, merging, approving, force-pushing and editing the
implementation under test. Required deliverables are a branch, a diff, test logs including the
sensitivity run, a pull request and a statement of what it did not check. The human gate
requires reading the diff rather than the agent's summary, re-running the tests locally rather
than trusting the committed logs, and classifying every claim in the agent's description.
Rollback is `git revert -m 1` on the merge commit, with secret rotation ordered before revert
if a secret ever leaks, since reverting does not remove it from history.

It was **not executed by an agent** — the tests in this PR were written and verified
interactively. The document is the specification, not a run log.

## Task 09 — Resolve and merge safely

All review comments were resolved and the checks re-run on the updated branch (95/95). The
merge decision and the gate checklist are in `docs/github/review/04-review-decision.md`:
every gate that can be evaluated from the code passes; the independent-approval gate and the
typecheck/lint/build gate are recorded as not satisfied, with the reason, rather than ticked.

The pull request was merged as a merge commit, **`3178d79`**, so the branch history stays
visible and a rollback is one `git revert -m 1` away. Issues #1 and #2 were closed
automatically by the `Closes` lines in the PR body; **#3 stays open** as the follow-up.
`main` after the merge: 95/95 tests passing. Full history and the post-merge test run:
`docs/evidence/09-final-history.txt`.

This report itself was added to `main` through a second small pull request rather than pushed
directly, for the same reason the first one went through review: the repository's own
contributing rules say nothing goes to `main` without a PR.

---

## Reflection — what the collaboration prevented or improved

The honest answer is that the review found more than the change did.

The change itself is small: one message, one guard, one formatter. If I had written it, run
the tests, seen 91 green and merged, I would have shipped three defects. The wording told the
user to book two shorter slots, which is wrong for any request meaningfully over the limit —
nobody would have noticed until a user followed the advice and failed again. The AC5 test
asserted on an object the function never received, so it was green by construction. And the
evidence script I wrote specifically to demonstrate the fix would have reported "ALL CASES
PASS" with the fix reverted, because it only compared reason codes.

What caught them was not one review but the split. The human pass read the message as a
sentence a person has to act on, which is how C1 surfaced; all three agents read past it,
because "is this advice true?" is not a security, performance or test question. The test agent
read the assertions as claims to be falsified and went straight to reverting the fix to see
which tests died — a check I had done once, at round one, and then stopped doing as I added
tests. Neither pass would have been enough alone.

The other thing the workflow forced was the distinction between a test passing and a test
guarding. "84 → 95 tests" is a number that looks like progress and means almost nothing on its
own; "R1–R3 fail when the fix is reverted, R4–R11 do not and are not meant to" is a claim
somebody can check. The same applies to the AI findings: two of the measurements I was given
did not reproduce on my machine, and both would have gone into this report as facts if the rule
had been "the agent said so" instead of "run it yourself."

The part the workflow could not fix is the one worth naming. The whole point of the gate in
Task 06 is that a second person looks at the change, and for this submission there was no
second person — I reviewed my own pull request. The AI reviewers partly substitute for that,
and in this case they caught real defects, but they are not independent in the way that matters:
I chose their perspectives, I wrote their briefs, and I decided which findings to act on. A
teammate who disagrees with the premise of the change is something no agent in this setup
provides.
