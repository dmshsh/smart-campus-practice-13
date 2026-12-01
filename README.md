# Smart Campus Room Availability Checker — Practice #13

Team workflow and collaboration practice (Git, issue tracking, code review) for the
**AI-Driven Software Engineering** course at KBTU.

- **Student:** Amangeldy Dinmukhammed (24B031640)
- **Class:** Tuesday, 16:00
- **Project:** Smart Campus Room Availability Checker, carried over from practices #06–#12
- **Live demo of the parent project:** https://smart-campus-room-av-8z3b.bolt.host
- **Source of the parent project:** https://bolt.new/~/sb1-nnrnvsjg
- **Previous practice repository:** https://github.com/dmshsh/smart-campus-practice-12

**The assignment report is [`docs/PRACTICE-13-REPORT.md`](docs/PRACTICE-13-REPORT.md)** — tasks
01–09, evidence matrix, test table and reflection. It is added to `main` after the pull request
is merged, so it can record the merge commit.

| Also in `docs/` | |
|---|---|
| `github/issue-1.md`, `issue-2.md`, `issue-3.md` | the issue bodies |
| `github/pull-request.md` | the PR description |
| `github/review/` | human review, AI review log, author responses, merge decision |
| `agent-task-issue-2.md` | Task 08 — bounded background-agent task specification |
| `evidence/` | raw test output, before/after runs, sensitivity runs |
| `screenshots/` | before/after of the validation message, desktop and 375px |

## What the app does

A student picks a start time (HH:MM on a fixed demo day) and a duration in minutes for
room **R-101** and immediately sees whether the room is available, and why. The demo clock is
fixed at `2026-10-27 08:00 UTC`, so results are deterministic. All bookings are fictional and
the checker never creates, changes or deletes a booking.

### Acceptance criteria (shared across the practices)

| ID | Criterion |
|---|---|
| AC1 | Start time is in the future |
| AC2 | Duration is > 0 and ≤ 120 minutes |
| AC3 | Overlapping bookings are unavailable |
| AC4 | A blocked room is unavailable |
| AC5 | The result is clear and bookings remain unchanged |
| AC6 | Invalid inputs show understandable feedback |

## Layout

```
src/availability.js     booking rules (AC1–AC4) — pure, must not change
src/contract.js         input validation (AC1, AC2, AC6) + call into the booking rules
src/time.js             strict HH:MM parser, fails closed with NaN
src/explain.js          optional "Explain availability" feature (Practice #11)
src/mockAdapter.js      mock LLM adapter — no network, no API key
src/fixtures.js         fixed clock, room and fictional bookings (frozen)
src/App.tsx             UI only: form, result card, bookings list
src/*.test.js           regression tests (node:test)
AGENTS.md               rules for AI agents working in this repository
docs/                   practice #13 evidence and report
```

## Setup

Requirements: **Node.js 20.19+ or 22.12+** (Vite 7) and npm.

```bash
git clone https://github.com/dmshsh/smart-campus-practice-13.git
cd smart-campus-practice-13
npm install
```

## Run the tests

The test suite uses the built-in Node test runner and has **no third-party dependencies**, so it
runs even on a bare checkout without `npm install`:

```bash
npm test
# equivalent to:
node --test src/availability.test.js src/time.test.js src/explain.test.js src/contract.test.js
```

Expected at the baseline commit: **84 passing, 0 failing**.

## Other checks

These need `npm install` first:

```bash
npm run typecheck   # tsc --noEmit -p tsconfig.app.json
npm run lint        # eslint .
npm run build       # vite build
npm run dev         # local dev server at http://localhost:5173
```

## Contributing workflow (used in this practice)

1. Open an issue with the current behaviour, the expected behaviour and acceptance criteria.
2. Create a branch named after the issue, for example `fix/duration-feedback`.
3. Keep the diff focused; booking logic and fictional data stay unchanged.
4. Commit with a message that references the issue (`#1`).
5. Push the branch and open a pull request into `main` — never push to `main` directly.
6. A second person reviews the diff against the acceptance criteria.
7. Merge only after human approval and passing tests.

Secrets are never committed: `.env*`, keys and generated output (`node_modules`, `dist`,
`coverage`, `build`) are excluded in `.gitignore`. The project has no backend and no API keys.
