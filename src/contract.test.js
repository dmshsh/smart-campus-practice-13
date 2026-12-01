// Practice #12 — the eight shared test cases (T1–T8) plus edge cases for the common contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRoom, validateRequest, formatDurationTooLong, MESSAGES } from './contract.js';
import { MAX_DURATION_MIN } from './availability.js';
import { NOW, DAY, ROOM, BOOKINGS } from './fixtures.js';

const ctx = { room: ROOM, bookings: BOOKINGS, day: DAY, now: NOW };
const snapshot = JSON.stringify(BOOKINGS);
const run = (startTime, durationMin, blocked = false) => checkRoom({ startTime, durationMin, blocked }, ctx);

test('T1 valid free interval 09:00 + 30 min -> Available', () => {
  assert.deepEqual(run('09:00', 30), {
    available: true, reasonCode: 'OK', kind: 'decision',
    message: 'Available — the room is free for the whole requested interval.',
  });
});

test('T2 overlap 10:30 + 30 min (booking 10:00–11:00) -> Unavailable OVERLAP', () => {
  const r = run('10:30', 30);
  assert.equal(r.available, false);
  assert.equal(r.reasonCode, 'OVERLAP');
  assert.equal(r.kind, 'decision');
});

test('T3 blocked room 09:00 + 30 min -> Unavailable ROOM_BLOCKED', () => {
  const r = run('09:00', 30, true);
  assert.equal(r.available, false);
  assert.equal(r.reasonCode, 'ROOM_BLOCKED');
});

test('T4 duration 0 -> validation error DURATION_NOT_POSITIVE', () => {
  const r = run('09:00', 0);
  assert.equal(r.kind, 'validation');
  assert.equal(r.reasonCode, 'DURATION_NOT_POSITIVE');
  assert.equal(r.available, false);
});

test('T5 duration 121 -> validation error DURATION_TOO_LONG', () => {
  const r = run('09:00', 121);
  assert.equal(r.kind, 'validation');
  assert.equal(r.reasonCode, 'DURATION_TOO_LONG');
});

test('T6 past start 07:00 (NOW 08:00) -> validation error START_IN_PAST', () => {
  const r = run('07:00', 30);
  assert.equal(r.kind, 'validation');
  assert.equal(r.reasonCode, 'START_IN_PAST');
});

test('T7 adjacent 11:00 + 120 min (touches 11:00 end and 13:00 start) -> Available', () => {
  assert.equal(run('11:00', 120).reasonCode, 'OK');
});

test('T8 booking data unchanged after T1–T7', () => {
  assert.equal(JSON.stringify(BOOKINGS), snapshot);
  assert.equal(BOOKINGS.length, 3);
  assert.ok(Object.isFrozen(BOOKINGS));
});

// ---- edge cases (not part of the shared 8, kept as regression guards) ----
test('E1 duration 120 is accepted (upper boundary)', () => {
  assert.equal(run('11:00', 120).available, true);
});
test('E2 duration 1 is accepted (lower boundary)', () => {
  assert.equal(run('09:00', 1).available, true);
});
test('E3 start exactly at NOW (08:00) is not in the future', () => {
  assert.equal(run('08:00', 30).reasonCode, 'START_IN_PAST');
});
test('E4 malformed / empty start time fails closed', () => {
  for (const s of ['', '9', '24:00', '09:60', 'abc', undefined, '<script>']) {
    assert.equal(run(s, 30).reasonCode, 'INVALID_START', String(s));
  }
});
test('E5 non-integer / empty / text duration -> INVALID_DURATION', () => {
  for (const d of ['', ' ', '1.5', 'abc', NaN, Infinity, null, undefined, '30min']) {
    assert.equal(run('09:00', d).reasonCode, 'INVALID_DURATION', String(d));
  }
});
test('E6 negative duration -> DURATION_NOT_POSITIVE; numeric string accepted', () => {
  assert.equal(run('09:00', -5).reasonCode, 'DURATION_NOT_POSITIVE');
  assert.equal(run('09:00', '30').reasonCode, 'OK');
});
test('E7 overlap that only partly covers a booking (12:30 + 60 -> 13:30)', () => {
  assert.equal(run('12:30', 60).reasonCode, 'OVERLAP');
});
test('E8 R-202 booking does not affect R-101 (15:00 + 60)', () => {
  assert.equal(run('15:00', 60).reasonCode, 'OK');
});
test('E9 validation runs before blocked flag (invalid input reported first)', () => {
  assert.equal(run('09:00', 0, true).reasonCode, 'DURATION_NOT_POSITIVE');
});
test('E10 validateRequest computes end = start + duration', () => {
  const v = validateRequest({ startTime: '09:00', durationMin: 45 }, { day: DAY, now: NOW });
  assert.equal(v.ok, true);
  assert.equal(v.endMs - v.startMs, 45 * 60 * 1000);
});


// ---------------------------------------------------------------------------
// Practice #13 — Issue #2: regression tests for the 121-minute feedback.
//
// R1-R3 are the actual regression guards: each one fails if the Issue #1 fix is
// reverted (see docs/evidence/04-sensitivity-new-tests-vs-baseline.txt).
// R4-R10 are boundary and guard tests around that behaviour; they are not
// expected to fail on revert and are not claimed to be.
//
// The limit is read from MAX_DURATION_MIN rather than hardcoded, so changing the
// rule does not turn these into false failures (AI test review, finding T6).
// ---------------------------------------------------------------------------

const atMost = new RegExp(`at most ${MAX_DURATION_MIN} minutes`);
const entered = (n) => new RegExp(`you entered ${n}\\b`);

test('R1 duration 121 -> message names the limit, the entered value and how far over', () => {
  // Both input shapes: the UI always passes a string (App.tsx keeps duration in state
  // as text), the contract is also called with numbers from tests and scripts.
  for (const durationMin of [121, '121']) {
    const r = run('09:00', durationMin);
    assert.equal(r.kind, 'validation', String(durationMin));
    assert.equal(r.reasonCode, 'DURATION_TOO_LONG', String(durationMin));
    assert.equal(r.available, false, String(durationMin));
    assert.match(r.message, atMost, String(durationMin));
    assert.match(r.message, entered(121), String(durationMin));
    assert.match(r.message, /\b1 minute over the limit\b/, String(durationMin));
    assert.match(r.message, /split it into shorter bookings/, String(durationMin));
  }
});

test('R2 duration 121 message is no longer the generic text', () => {
  assert.notEqual(run('09:00', 121).message, MESSAGES.DURATION_TOO_LONG);
});

test('R3 the over-limit amount is correct and pluralised', () => {
  const expected = [
    [121, '1 minute over the limit'],
    [122, '2 minutes over the limit'],
    [145, '25 minutes over the limit'],
  ];
  for (const [durationMin, phrase] of expected) {
    const m = run('09:00', durationMin).message;
    assert.match(m, entered(durationMin), String(durationMin));
    assert.match(m, new RegExp(phrase), String(durationMin));
  }
});

test('R4 the 120-minute boundary is accepted and reads differently from 121', () => {
  // 11:00 + 120 = 13:00 touches the 10:00-11:00 and 13:00-14:00 bookings only at their
  // endpoints, so the boundary is exercised on a genuinely free slot.
  const ok = run('11:00', 120);
  assert.equal(ok.kind, 'decision');
  assert.equal(ok.reasonCode, 'OK');
  assert.equal(ok.message, MESSAGES.OK);
  assert.notEqual(ok.message, run('09:00', 121).message);
});

test('R5 duration 119 just under the limit is still accepted', () => {
  assert.equal(run('11:00', MAX_DURATION_MIN - 1).reasonCode, 'OK');
});

test('R6 duration 0 keeps its own message, not the too-long one', () => {
  const r = run('09:00', 0);
  assert.equal(r.reasonCode, 'DURATION_NOT_POSITIVE');
  assert.equal(r.message, MESSAGES.DURATION_NOT_POSITIVE);
});

test('R7 formatDurationTooLong, called directly, falls back for unusable input', () => {
  // These values never reach the formatter through checkRoom - validateRequest rejects
  // them first - but the function is exported, so its guard is part of the API surface.
  for (const d of [MAX_DURATION_MIN, 0, -1, 120.5, NaN, Infinity, 1e21, '121']) {
    assert.equal(formatDurationTooLong(d), MESSAGES.DURATION_TOO_LONG, String(d));
  }
  assert.notEqual(formatDurationTooLong(121), MESSAGES.DURATION_TOO_LONG);
});

test('R8 a very large duration falls back instead of printing exponent notation', () => {
  // Number.isInteger(1e21) is true, so the first version of the guard let "1e+21"
  // reach the user. Number.isSafeInteger does not (AI security review, finding S3).
  assert.equal(formatDurationTooLong(1e21), MESSAGES.DURATION_TOO_LONG);
  assert.doesNotMatch(formatDurationTooLong(999999), /e\+/);
});

test('R9 the message stays within the length the UI is designed for', () => {
  // The duration field is maxLength=6, so six digits is the longest value a user can echo.
  assert.ok(run('09:00', 999999).message.length <= 280, run('09:00', 999999).message.length);
});

test('R10 an over-limit request short-circuits before the bookings are read (AC5)', () => {
  // The point is not only that bookings are unchanged, but that validation returns before
  // checkAvailability is reached at all. A proxy that throws on any read proves it.
  const trap = new Proxy([], {
    get(target, prop) {
      if (prop === 'length' || prop === Symbol.iterator) throw new Error('bookings were read');
      return target[prop];
    },
  });
  const r = checkRoom({ startTime: '09:00', durationMin: 121 }, { ...ctx, bookings: trap });
  assert.equal(r.reasonCode, 'DURATION_TOO_LONG');
  assert.equal(JSON.stringify(BOOKINGS), snapshot);
});

test('R11 a decision that does read the bookings still does not mutate them (AC5)', () => {
  const copy = BOOKINGS.map((b) => Object.freeze({ ...b }));
  const frozen = Object.freeze(copy);
  const r = checkRoom({ startTime: '10:30', durationMin: 30 }, { ...ctx, bookings: frozen });
  assert.equal(r.reasonCode, 'OVERLAP');
  assert.deepEqual(frozen, BOOKINGS);
  assert.equal(JSON.stringify(BOOKINGS), snapshot);
});
