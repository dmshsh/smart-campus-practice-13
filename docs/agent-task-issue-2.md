# Task 08 — Background-agent task specification for Issue #2

Hypothetical task for an asynchronous background coding agent (Lecture #13). It was **not
executed by an agent in this practice** — the regression tests in this PR were written and
verified interactively. This document is the bounded task definition such an agent would be
given, plus the gates that would apply to whatever it returned.

## 1. Goal

Implement Issue #2: add regression tests that pin the 121-minute validation feedback produced
by Issue #1, so the wording cannot silently regress. Tests only — no behaviour change.

## 2. Definition of done

- `npm test` passes on the agent's branch.
- The new tests **fail** when run against `main` at the baseline commit (sensitivity proof).
- Issue #2 acceptance criteria AC2.1–AC2.8 are each covered by at least one assertion.
- A pull request exists with a diff, the test logs and a filled-in risk section.

## 3. Repository and starting point

| Field | Value |
|---|---|
| Repository | `dmshsh/smart-campus-practice-13` (public, fictional data only) |
| Base branch | `main` |
| Agent branch | `test/121-regression-agent` (must not already exist) |
| Baseline commit | `f4432c2` |

## 4. Allowed files

The agent may create or modify **only**:

- `src/contract.test.js`
- `docs/evidence/agent/*.txt` (its own run logs)

The agent may **read** any file in the repository to understand the code.

Explicitly **read-only, never modified**:

- `src/availability.js`, `src/fixtures.js` — booking rules and fictional data (AC5)
- `src/contract.js`, `src/contract.d.ts` — the implementation under test; changing it would
  let the agent make its own tests pass
- `src/App.tsx`, `src/explain.js`, `src/mockAdapter.js`, `src/time.js`
- `package.json`, `package-lock.json`, any config file, `AGENTS.md`, `README.md`, `.gitignore`
- the `.git` directory other than through the git commands listed below

If the task cannot be completed inside this file list, the agent **stops and reports**
instead of widening its own scope.

## 5. Allowed commands

```
git checkout -b test/121-regression-agent
git add src/contract.test.js docs/evidence/agent
git commit
git push origin test/121-regression-agent
npm test
node --test src/contract.test.js
node scripts/practice13-cases.mjs
```

Anything else — including `npm install`, `npm run build`, `npx`, `curl`, `wget`, `ssh`,
`sudo`, `rm -rf`, `git push --force`, `git rebase`, `git merge`, `git tag`, `gh pr merge`,
and any command that writes outside the repository — requires a human to approve it first.

## 6. Runtime and sandbox boundaries

| Boundary | Value |
|---|---|
| Environment | ephemeral container, destroyed after the run |
| Filesystem | the repository working tree only; no access to the host, to other repositories, or to the user's home directory |
| Network | **none**, except the git remote for `git push` of its own branch. The suite is built on the Node test runner and needs no package downloads |
| Runtime limit | 15 minutes wall clock; the agent aborts and reports partial work after that |
| Iteration limit | 20 tool calls, or 3 consecutive failing `npm test` runs, whichever comes first |
| Node version | 22.x, matching the project requirement |
| Concurrency | one agent run per issue; no spawning of further agents |

## 7. Prohibited

- Reading, printing, creating or committing secrets, tokens, API keys, `.env*` files or
  anything matching `*.pem` / `*.key`. If such a file is found, the agent reports it and stops.
- Any access to production systems, real booking data, real student data, or any environment
  other than this repository.
- Deploying, publishing, or touching the live demo (`smart-campus-room-av-8z3b.bolt.host`).
- Pushing to `main`, merging its own pull request, approving a review, dismissing a review,
  force-pushing, or changing branch-protection, CI, or repository settings.
- Changing `src/contract.js` to make a failing test pass.
- Deleting or weakening an existing test. Existing assertions may be extended, never removed.
- Editing this specification or `AGENTS.md`.

## 8. Required deliverables

1. The branch `test/121-regression-agent` pushed to the remote.
2. A unified diff of every change it made.
3. Raw logs, committed under `docs/evidence/agent/`:
   - `npm test` on the branch (must pass);
   - the new tests run against the baseline commit (must fail — the sensitivity proof);
   - the exact commands and their exit codes.
4. A pull request into `main` containing: the issue link, what it changed, which acceptance
   criterion each new test covers, the test logs, anything it could not verify, and any
   assumption it had to make.
5. An explicit statement of what it did **not** check.

## 9. Human approval gate

The pull request is treated as a proposal from an untrusted author:

1. A human reviewer reads the full diff — not the agent's summary of it.
2. The reviewer re-runs `npm test` locally and re-runs the sensitivity check, rather than
   trusting the committed logs.
3. The reviewer confirms that `src/contract.js`, `src/availability.js` and `src/fixtures.js`
   are untouched (`git diff --stat main...test/121-regression-agent`).
4. The reviewer checks the diff for anything unrelated to the issue, and for any secret.
5. Every claim in the agent's PR description is marked **confirmed**, **unverified** or
   **unsupported**. An unsupported claim means the PR is rejected, not edited.
6. Only a human may approve. Only a human may merge. The merge button stays with the reviewer.

If any gate fails, the PR stays open with **NO MERGE** and the blocker written in the thread.

## 10. Rollback

| Situation | Action |
|---|---|
| Problem found before merge | Close the PR, delete the branch. Nothing on `main` is affected. |
| Problem found after merge | `git revert -m 1 <merge commit>` on a new branch, reviewed and merged the same way. No force-push, no history rewrite, so the agent's work stays auditable. |
| Agent pushed something outside its allowed files | Revert as above and remove the agent's push access before any re-run. |
| Agent exposed a secret | Rotate the secret first, then revert, then audit the run log. Reverting a commit does not remove it from the history. |

Recovery target: `main` can be returned to the pre-merge commit within one review cycle,
because the merge is a single commit and the baseline commit `f4432c2` is tagged in the
report's evidence matrix.
