## Task 07 — Simulated AI-agent review (three perspectives, read-only)

**Tool:** Claude (Anthropic), model Claude Opus 5, run through the Claude desktop app.
**Mode:** three separate read-only reviewer agents — security, performance, tests. Each was
given the diff (`git diff main..fix/duration-feedback -- src scripts`) and read access to the
repository, and was explicitly told not to create, modify or delete any file. None of them had
write access and none of them pushed anything.
**Reviewed commit:** `fcaf09a` (before the review round-2 changes).

**Rule applied:** no AI claim was accepted on its own authority. Every finding below was
re-checked by running the code, and is marked:

- **confirmed** — reproduced independently;
- **unverified** — plausible but could not be reproduced exactly;
- **unsupported** — contradicted by the code or by a run.

Six findings led to code changes. The rest are recorded with the reason they were not acted on.

---

### Security reviewer

| ID | Sev | Location | Claim | Verification | Action |
|---|---|---|---|---|---|
| S1 | low | `src/contract.js:25`, `:64` | `invalid()` now accepts an arbitrary message string, so the "every message is a frozen constant" invariant is gone and the type declaration does not constrain the second argument | **confirmed** — the signature is `invalid(reasonCode, message = MESSAGES[reasonCode])` and only `formatDurationTooLong` is declared in `contract.d.ts` | **accepted risk, not changed.** The parameter is internal (not exported) and has exactly one non-default caller. Passing `{ reasonCode, detail }` instead would widen the diff past Issue #1. Noted as a follow-up. |
| S2 | info | `src/contract.js:42` → `src/App.tsx:135` | A user-controlled value is reflected into the message, but it cannot carry an injection payload | **confirmed** — `durationMin: '<script>alert(1)</script>'` returns `INVALID_DURATION`; the digit-only parser rejects it before the formatter, and React escapes the text node | none needed |
| S3 | info | `src/contract.js:39` | The echoed value has no upper bound: `Number.isInteger(1e21)` is `true`, so `1e+21` could reach user-facing text | **confirmed** — reproduced: the old guard returned `… you entered 1e+21, which is 1e+21 minutes over the limit …` | **fixed** — the guard is now `Number.isSafeInteger`; `1e21` falls back to the generic text. Pinned by test R8. |

The security reviewer also noted that `@supabase/supabase-js` is still a dependency in
`package.json` while `AGENTS.md` forbids wiring it up. **Confirmed**, but pre-existing and not
touched by this PR — out of scope here.

### Performance reviewer

| ID | Sev | Location | Claim | Verification | Action |
|---|---|---|---|---|---|
| P1 | low | `src/contract.js:36-45` | Building the message costs ~65 ns/call versus ~1.3 ns for returning the constant — a 50× constant factor on a path that runs at most once per button press | **confirmed in conclusion, unverified in figures** — my own run over 2,000,000 iterations gave 50.3 ns and 1.19 ns, not 65 ns and 1.3 ns. The ratio and the conclusion hold; the exact numbers are not reproducible, so they are not quoted as fact. | none — one call per form submit |
| P2 | info | `src/contract.js:36` | `Number.isFinite(x) \|\| !Number.isInteger(x)` is redundant: `isInteger` already rejects `NaN` and `Infinity` | **confirmed** — `Number.isInteger(NaN) === false`, `Number.isInteger(Infinity) === false` | **fixed** in the new guard, which is a single `Number.isSafeInteger` call. The identical pre-existing pair in `validateRequest` was left alone: it is not part of this issue. |
| P3 | info | `package.json:10` | The new evidence script is not wired into `npm test`, so it would never run | **confirmed** — `grep practice13-cases package.json` returned nothing | **fixed** — added `npm run test:cases` |
| P4 | info | `src/App.tsx:53`, `:135` | Re-render behaviour is unchanged; the message is a text node and is not used as a memo dependency or key | **confirmed** — `checkRoom` is called from the submit handler only; the single render site is line 135 | none |
| P5 | info | `src/contract.js:25` | The default parameter is cost-free for the seven unchanged call sites | **confirmed** — a default is evaluated only when the argument is `undefined` | none |

### Test reviewer

| ID | Sev | Location | Claim | Verification | Action |
|---|---|---|---|---|---|
| T1 | high | `src/contract.test.js` R4, R5, R7 | Three of the seven new tests still pass when the Issue #1 fix is reverted, so they are not regression guards, although the block header says they are | **confirmed** — re-running the suite against the baseline `contract.js` shows only R1, R2 and R3 failing | **fixed** — the block comment now states that R1–R3 are the guards and the rest are boundary tests; R4 was strengthened so it compares the two messages |
| T2 | high | old R7 | The AC5 test asserted on the module-level `BOOKINGS` instead of the `frozen` array it passed in, and the over-limit path never reaches `checkAvailability` at all, so it gave no real AC5 coverage | **confirmed** — a `Proxy` that throws on any read of the bookings array was never triggered on the over-limit path | **fixed** — split into R10 (the proxy proves the short-circuit) and R11 (the `OVERLAP` path, which does read the bookings, asserting on the array actually passed in) |
| T3 | medium | old R4 | `assert.doesNotMatch(r.message, /over the limit/)` on the `OK` path is tautological: that message is a frozen constant with no digits in it | **confirmed** | **fixed** — replaced with `assert.equal(ok.message, MESSAGES.OK)` plus a comparison against the 121 message |
| T4 | medium | `src/contract.test.js` | Every new test passed `durationMin` as a number, but the UI always passes a string, so the real input shape was uncovered | **confirmed** — `App.tsx:28` keeps duration in state as text | **fixed** — R1 now loops over `[121, '121']`; case C11 covers it in the script |
| T5 | medium | `src/explain.js:26` | A second user-facing text for the same rule was not updated, and `explain.test.js:58` pins the old wording; that branch is also unreachable from the UI | **confirmed** — the explanation panel is gated on `result.kind === 'decision'` (`App.tsx:146`) while an over-limit result is `kind: 'validation'`, and `validateRequest` returns before `checkAvailability` could produce `TOO_LONG` | **not fixed here** — out of scope for #1, tracked as follow-up issue #3 |
| T6 | medium | `src/contract.test.js` | Assertions hardcoded `120` and long prose, and `/you entered 121/` also matches `"you entered 1210"` | **confirmed** — the regex test returns `true` for `1210` | **fixed** — regexes are built from `MAX_DURATION_MIN` and the echoed value is bounded with `\b` |
| T7 | low | R4, R5 | The new tests duplicate existing cases on identical inputs | **confirmed** — `run('11:00', 120)` already appears in T7 and E1 | **partly fixed** — the old R5 was replaced by a 119-minute case that was genuinely missing; R4 was rewritten to assert something the older tests do not |
| T8 | low | old R6 | The guard is unreachable through the public API, and `assert.equal(a === b, false)` reports `true !== false` on failure instead of the strings | **confirmed** | **fixed** — renamed to say it is a direct-call guard, and switched to `assert.notEqual` |
| T9 | low | `src/contract.test.js` | Boundary coverage was 120/121 only; 119 and the minimal plural case 122 were missing. Caution: a 119-minute test must not start at 09:00, because 09:00+119 hits the 10:00–11:00 booking | **confirmed** — `run('09:00', 119)` returns `OVERLAP`, `run('11:00', 119)` returns `OK` | **fixed** — R5 covers 119 at 11:00, and R3 is now a table of 121 / 122 / 145 |
| T10 | low | `scripts/practice13-cases.mjs:30` | The script compared only the reason code, so it would report `ALL CASES PASS` even with the fix reverted | **confirmed** | **fixed** — each case now also asserts a fragment of the message; against the baseline the script fails on C3, C4 and C11 |
| T11 | info | `src/App.tsx:135` | There is no UI test at all, and the message grew several times in length inside a fixed-size result card | **confirmed in substance, figures corrected** — the reviewer measured 151 characters; the final wording is 159 for 121 minutes and 168 at six digits (the reviewer saw the pre-round-2 text). No DOM-test dependency exists in `package.json`. | **partly fixed** — R9 bounds the message at 280 characters, matching `OUTPUT_LIMITS.maxChars` in `explain.js`. A UI test needs a DOM test runner, which the offline sandbox cannot install; recorded as a known gap. |

---

### Summary

| | Security | Performance | Tests |
|---|---|---|---|
| findings | 3 | 5 | 11 |
| confirmed | 3 | 4 | 11 |
| confirmed in conclusion, figures not reproduced | 0 | 1 (P1) | 1 (T11) |
| unsupported | 0 | 0 | 0 |
| led to a code change | 1 (S3) | 2 (P2, P3) | 8 (T1, T2, T3, T4, T6, T8, T9, T10) + T11 partly |

Nothing was unsupported in this round, which is itself worth noting: the three agents each
stayed inside the perspective they were given and quoted code rather than asserting. The two
findings that mattered most — T1 and T2 — were about the tests written for Issue #2 being
weaker than their own comment claimed. The human review had missed both. The two reviews were
complementary rather than redundant: the human pass caught a wrong recommendation in the user
text (C1), which all three agents read past.

Where an agent gave a number, the number was re-measured rather than copied; in two places
(P1, T11) my measurement differed from the agent's, so the agent's figures are not repeated
as fact anywhere in this report.
