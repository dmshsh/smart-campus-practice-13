## Author responses — round 1 and round 2

**Author:** @dmshsh · **Branch updated:** `fix/duration-feedback`, commit added after review.

### To C1 (request changes) — suggested next step is wrong for large inputs

Agreed, and reproduced before changing anything:

```
formatDurationTooLong(600)
→ … you entered 600, which is 480 minutes over the limit. Shorten the request to 120 minutes
  or book two shorter slots.
```

480 minutes over means five slots, not two. Changed the wording so it does not promise a
number of slots:

```diff
-    `or book two shorter slots.`
+    `or split it into shorter bookings.`
```

R1 now asserts the new phrase, so the old promise cannot come back.

### To C2 (question) — AC6 on a 375px viewport

Measured rather than asserted. At a 375px viewport the result card is 343px wide and
`document.scrollWidth === document.clientWidth`, so there is no horizontal scrolling:

```
result box: { x: 16, y: 727.95, width: 343, height: 220.38 }
overflow  : { horizontalScroll: false, elWidth: 343, viewport: 375 }
```

Screenshot added: `docs/screenshots/04-after-121-mobile-375.png`. The first run of this check
did show horizontal scrolling — that turned out to be a missing viewport meta tag in the
screenshot harness, not in the app; `index.html` has always had it. The harness was fixed so
the evidence reflects the app rather than the harness.

I also added R9, which bounds the message at 280 characters — the same limit
`explain.js` already applies to generated text. Longest real case is 168 characters, with a
six-digit duration (the input field is `maxLength={6}`).

### To C3 (question) — wording drift with `src/explain.js`

Intentional for this PR, and now tracked rather than forgotten. The AI test review (T5) found
more than I did: `explain.test.js:58` actively pins the old wording, and that code path is
unreachable from the UI for this rule, because the explanation panel only renders when
`result.kind === 'decision'` while an over-limit result is `kind: 'validation'`.

Fixing it properly means either sharing one formatter between the two layers or deleting a
dead branch — both wider than Issue #1. Opening **follow-up issue #3** rather than doing it
here, and linking it from this PR.

### To C4 (nit) — the guard accepts numbers it should not

Agreed, and the AI security review (S3) independently reached the same line. Reproduced:

```
formatDurationTooLong(1e21)
→ … you entered 1e+21, which is 1e+21 minutes over the limit …
```

Replaced the three-part condition with one `Number.isSafeInteger` check, which rejects `NaN`,
`Infinity`, non-integers **and** values large enough to be printed in exponent notation. R8
pins it. This also removes the redundant `isFinite` call that the performance review flagged
as P2. The identical pre-existing pair in `validateRequest` is left as it is — it is not part
of this issue and changing it would put untested lines in this diff.

### To C5 (nit) — the script is not runnable through npm

Added `"test:cases": "node scripts/practice13-cases.mjs"`.

### To the AI test review, T1 and T2 — the regression tests were weaker than their own comment claimed

This is the part of the review I got wrong, so it is worth stating plainly rather than burying
in the table.

- **T2** is a real defect in my test: R7 passed a frozen copy into `checkRoom` and then asserted
  on the module-level `BOOKINGS`, which the call never received. On top of that, an over-limit
  request returns from `validateRequest` before `checkAvailability` is reached, so no bookings
  array is read at all. The test could not have failed. Verified with a `Proxy` that throws on
  any read of the array: it never threw.
  Replaced by two tests — R10 uses that proxy to prove the short-circuit, and R11 asserts
  non-mutation on the `OVERLAP` path, which actually does read the bookings.
- **T1** is also right: R4, R5 and R7 passed with the fix reverted while the block comment above
  them claimed the whole block guarded the fix. The comment now says which tests are regression
  guards (R1–R3, each of which fails on revert) and which are boundary tests.

Suite after the changes: **95 passing, 0 failing**, and the evidence script now fails on the
baseline as well, which it did not before (T10).
