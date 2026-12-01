# Issue #2 — Add a regression test for a 121-minute request

**Type:** test
**Labels:** `test`, `regression`, `practice-13`
**Owner:** @dmshsh
**Related:** depends on #1

## Problem

`src/contract.test.js` already has `T5 duration 121 -> validation error DURATION_TOO_LONG`,
but it only asserts the reason code:

```js
test('T5 duration 121 -> validation error DURATION_TOO_LONG', () => {
  const r = run('09:00', 121);
  assert.equal(r.kind, 'validation');
  assert.equal(r.reasonCode, 'DURATION_TOO_LONG');
});
```

Nothing asserts the text the user reads. The improved wording from #1 could therefore be
reverted, truncated or replaced by the generic sentence and the suite would stay green.

## Expected behaviour

Tests that fail if the 121-minute feedback loses any part of the improvement, and that also
cover the boundary around it so the fix cannot be "achieved" by rejecting valid input.

## Acceptance criteria

- **AC2.1** A test asserts that the 121-minute message contains the limit, the entered value,
  the over-limit amount and a suggested next step.
- **AC2.2** A test asserts the message is no longer equal to `MESSAGES.DURATION_TOO_LONG`.
- **AC2.3** A test covers the plural form (145 minutes → `25 minutes over the limit`).
- **AC2.4** A test covers the 120-minute boundary: it stays available and never shows the
  too-long text. Use `11:00 + 120` — `09:00 + 120` ends at 11:00 and overlaps the
  10:00–11:00 booking, so it would fail for an unrelated reason.
- **AC2.5** A test covers that duration 0 keeps `DURATION_NOT_POSITIVE` and its own message.
- **AC2.6** A test covers the fallback: the formatter returns the generic text for an amount
  that is not a usable integer over the limit.
- **AC2.7** A test freezes the bookings and asserts an over-limit request does not touch them (AC5).
- **AC2.8** Sensitivity: the new tests must fail when run against the baseline `contract.js`.
  A passing test that would also pass without the fix proves nothing.

## Definition of done

`npm test` passes on the branch, the new tests fail on the baseline commit, and the run
output of both is committed under `docs/evidence/`.
