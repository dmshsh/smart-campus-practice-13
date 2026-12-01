## Human code review — round 1

**Reviewer:** @dmshsh · **Review date:** 1 December 2026 · **Reviewed commit:** `fcaf09a`
**Checked against:** Issue #1 (AC1.1–AC1.6), Issue #2 (AC2.1–AC2.8), project AC1–AC6.

> **Team-roles note, stated up front for the grader.** The practice asks for an independent
> teammate to review and approve. For this submission the author and the reviewer are the same
> person, so this is a self-review carried out as a separate, written pass against the
> acceptance criteria — not an independent approval. GitHub also does not allow the author of a
> pull request to approve it, so there is no green "Approved" badge on this PR. What the review
> gate actually produced is recorded in `04-review-decision.md`.

### What I checked

| Area | Result |
|---|---|
| Behaviour vs Issue #1 AC1.1–AC1.6 | AC1.1, AC1.2, AC1.4, AC1.5, AC1.6 pass. AC1.3 ("suggests a next step") — see C1 below. |
| Behaviour vs Issue #2 AC2.1–AC2.8 | All covered; the sensitivity run in `docs/evidence/04-sensitivity-new-tests-vs-baseline.txt` is the part I most wanted to see and it is there. |
| Security | No new input reaches the DOM unescaped; `MESSAGES` is still frozen; nothing added to `package.json`. See C4. |
| Readability | `formatDurationTooLong` is a single pure function with a doc comment. The `invalid()` default parameter keeps the other seven call sites unchanged. Fine. |
| Regression coverage | `git diff --stat main...fix/duration-feedback -- src/availability.js src/fixtures.js` is empty — the booking rules and fictional data are untouched, as required by AC5 and `AGENTS.md`. |
| Scope | Diff outside `docs/` touches three source files plus one script. Focused. |

---

### C1 — `request changes` — the suggested next step is wrong for large inputs

`src/contract.js:44`

```
or book two shorter slots.
```

The advice is correct for 121 minutes but false as soon as the request is meaningfully longer.
Checked:

```
formatDurationTooLong(600)
→ ... you entered 600, which is 480 minutes over the limit. Shorten the request to 120 minutes
  or book two shorter slots.
```

600 minutes needs five slots, not two. AC1.3 asks the message to suggest a next step; a next
step that does not work is worse than no suggestion, because the user follows it and fails
again. Please make the wording independent of how far over the limit the request is.

### C2 — `question` — does the longer text still satisfy AC6 on mobile?

`AGENTS.md` states AC6 as "clear Available/Unavailable feedback on desktop **and 375px
mobile**". The message grew from 38 to ~150 characters. The screenshots in the PR are desktop
only. Does the result card still wrap without horizontal scrolling at 375px? Please attach
evidence rather than an assurance.

### C3 — `question` — wording drift between the two user-facing layers

`src/explain.js:26` still reads:

```js
TOO_LONG: `Bookings may not be longer than ${MAX_DURATION_MIN} minutes.`,
```

So a student who presses "Explain availability" can see the old phrasing next to the new one.
Is that intentional for this PR, and if so where is it tracked? I am not asking for it to be
fixed here if it widens the diff — I am asking for it not to be forgotten.

### C4 — `nit` — the guard accepts numbers it should not

`src/contract.js:36`

```js
if (!Number.isFinite(durationMin) || !Number.isInteger(durationMin) || durationMin <= MAX_DURATION_MIN) {
```

`Number.isInteger` already returns `false` for `NaN` and `Infinity`, so the `isFinite` term can
never change the outcome. More importantly `Number.isInteger(1e21) === true`, so a large value
would be interpolated into user-facing text in exponent notation. Low impact through the UI
(the duration field is `maxLength={6}`), but the function is exported and the UI is not the
only possible caller. Worth tightening while this code is open.

### C5 — `nit` — the new evidence script is not runnable through npm

`scripts/practice13-cases.mjs` is referenced in the PR description as test evidence but there
is no npm script for it, so it is easy to forget it exists. A one-line `"test:cases"` entry
would be enough.
