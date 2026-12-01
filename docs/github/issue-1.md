# Issue #1 — Improve the feedback for a duration longer than 120 minutes

**Type:** bug / UX
**Labels:** `bug`, `validation`, `ac6`, `practice-13`
**Owner (author of the fix):** @dmshsh
**Reviewer:** @dmshsh (see the note on team roles in the report)
**Related:** blocks #2

## Current behaviour

With the demo clock at `2026-10-27 08:00 UTC` and room `R-101`, entering start `09:00`
and duration `121` returns:

```
DURATION_TOO_LONG — Duration must be at most 120 minutes.
```

The text only restates the rule. It does not show what was entered, how far over the limit
it is, or what the student should do next. The same single sentence appears for 121 minutes
and for 600 minutes, so the feedback does not help the user correct the input (AC6).

Source: `src/contract.js`, `MESSAGES.DURATION_TOO_LONG`.

## Expected behaviour

The validation message should:

1. keep the limit visible (120 minutes);
2. echo the duration the user actually entered;
3. say how far over the limit it is, with correct singular/plural;
4. suggest the next step (shorten the request, or book two shorter slots).

Target text for 121 minutes:

```
Duration must be at most 120 minutes — you entered 121, which is 1 minute over the limit.
Shorten the request to 120 minutes or book two shorter slots.
```

## Acceptance criteria

- **AC1.1** A request with duration 121 still returns `available: false`, `kind: 'validation'`
  and `reasonCode: 'DURATION_TOO_LONG'` — only the `message` field changes.
- **AC1.2** The message contains the limit (`120`), the entered amount and the number of
  minutes over the limit, pluralised correctly (`1 minute`, `25 minutes`).
- **AC1.3** The message suggests a next step.
- **AC1.4** Duration 120 is still accepted; duration 0 and negative durations keep their own
  messages (`DURATION_NOT_POSITIVE`), and non-numeric input keeps `INVALID_DURATION`.
- **AC1.5** `src/availability.js` (booking rules) and `src/fixtures.js` (fictional bookings)
  are not modified; no booking data is created, changed or deleted (AC5).
- **AC1.6** The whole existing suite still passes (84 tests at the baseline commit).

## Out of scope

- The booking decision itself and the overlap/blocked rules.
- The wording used by the optional "Explain availability" feature
  (`src/explain.js`, `TOO_LONG`). It is a separate text on a separate code path; changing it
  would widen the diff beyond this issue.
- Any input-mask or client-side `max` attribute work on the duration field.

## Reproduction steps

```bash
git clone https://github.com/dmshsh/smart-campus-practice-13.git
cd smart-campus-practice-13
node scripts/practice13-cases.mjs   # case C3
```

Or in the UI: open the app, set start `09:00`, duration `121`, press **Check availability**.
