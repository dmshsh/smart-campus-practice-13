## Review decision

**Decision: approve with the independent-approval gate recorded as NOT satisfied.**

### Gate checklist

| Gate | Status | Evidence |
|---|---|---|
| Issue is clear and linked to the PR | pass | #1 and #2, both with acceptance criteria; the PR closes both |
| Diff is focused | pass | outside `docs/`: `src/contract.js`, `src/contract.d.ts`, `src/contract.test.js`, `scripts/practice13-cases.mjs`, `package.json` |
| No secrets, no unrelated changes | pass | nothing added to dependencies; `.gitignore` excludes `.env*`, keys and generated output; the security review found no secret in the diff |
| Booking rules and fictional data untouched | pass | `git diff --stat main...fix/duration-feedback -- src/availability.js src/fixtures.js` is empty |
| Required tests pass and the evidence is visible | pass | 95/95; raw logs in `docs/evidence/` |
| Tests actually detect the regression | pass | R1–R3 and cases C3, C4, C11 fail against the baseline (`docs/evidence/06-sensitivity-vs-baseline.txt`) |
| Reviewer questions answered | pass | C1–C5 answered; C1 and C4 produced code changes |
| AI findings verified, not trusted | pass | all 19 findings re-checked by running the code; two sets of figures were corrected |
| **Human reviewer, other than the author, approves** | **not satisfied** | the author and the reviewer are the same person for this submission |
| `typecheck` / `lint` / `build` pass | **run locally, output not captured** | could not run in the preparation environment (no network, so no `npm install`); the author ran all three locally after the merge and reported them passing. Recorded as a report, not as committed evidence |

### Justification for merging

Every gate that can be evaluated from the code is satisfied, and the two that are not are
limitations of the setup rather than unanswered questions about the change:

1. **Independent approval.** GitHub does not let the author of a pull request approve it, so
   there is no "Approved" badge here and none is claimed. What exists instead is a written
   review against the acceptance criteria, recorded before the changes it asked for, plus a
   three-role AI review whose findings were independently reproduced. That is weaker than a
   second person, and it is stated in the report rather than papered over. If a teammate
   reviews before submission, their approval is added to this thread and this line is updated.
2. **typecheck / lint / build.** The change is plain JavaScript in a file with a matching
   `.d.ts`, and the test suite runs on the Node test runner with no dependencies, so the part
   that could be verified in the preparation environment was verified there. The three
   commands were run locally by the author after the merge and reported as passing. That
   report is not the same thing as committed evidence — the raw output is not in the
   repository — so it is written down as a report rather than counted as a verified gate.

### What the review actually prevented

- A user-facing instruction that is wrong for most inputs over the limit (C1).
- A test that asserted on an object the function under test never received, and could not have
  failed (T2).
- A test block whose comment claimed a guarantee three of its tests did not provide (T1).
- An evidence script that would have reported "ALL CASES PASS" with the fix reverted (T10).
- Exponent notation reaching user-facing text for large values (S3, C4).

Three of those five came from the AI review and two from the human pass, which is the argument
for running both rather than either alone.

### Follow-ups opened, not fixed here

- **#3** — align or remove the duplicate "over 120 minutes" wording in `src/explain.js`, and
  decide what to do with the test that pins the old text on an unreachable branch (T5).
- UI-level test coverage: no DOM test runner is installed, so `src/App.tsx` has no automated
  test. Recorded as a known gap (T11).
- `invalid()` takes an unconstrained message string; consider passing a structured detail
  instead (S1).
