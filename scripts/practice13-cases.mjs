// Practice #13 — Task 04 evidence: runs the cases the task asks for and prints the
// observed reason code and the exact message the user would see.
// Usage: node scripts/practice13-cases.mjs
import { checkRoom } from '../src/contract.js';
import { NOW, DAY, ROOM, BOOKINGS } from '../src/fixtures.js';

const ctx = { room: ROOM, bookings: BOOKINGS, day: DAY, now: NOW };
const before = JSON.stringify(BOOKINGS);

// [id, label, startTime, durationMin, blocked, expected reasonCode, expected message fragment]
// The message column matters: without it this script would still report PASS with the
// Issue #1 fix reverted (AI test review, finding T10).
const cases = [
  ['C1', 'duration 0', '09:00', 0, false, 'DURATION_NOT_POSITIVE', 'greater than 0'],
  ['C2', 'duration 120 on a free slot (11:00-13:00)', '11:00', 120, false, 'OK', 'free for the whole requested interval'],
  ['C3', 'duration 121 (the change under review)', '09:00', 121, false, 'DURATION_TOO_LONG', 'you entered 121, which is 1 minute over the limit'],
  ['C4', 'duration 145 (plural over-limit)', '09:00', 145, false, 'DURATION_TOO_LONG', 'you entered 145, which is 25 minutes over the limit'],
  ['C5', 'overlap 10:30 + 30 (booking 10:00-11:00)', '10:30', 30, false, 'OVERLAP', 'overlaps an existing booking'],
  ['C6', 'blocked room 09:00 + 30', '09:00', 30, true, 'ROOM_BLOCKED', 'the room is blocked'],
  ['C7', 'adjacent 11:00 + 60 (touches 11:00 end)', '11:00', 60, false, 'OK', 'free for the whole requested interval'],
  ['C8', 'adjacent 12:00 + 60 (touches 13:00 start)', '12:00', 60, false, 'OK', 'free for the whole requested interval'],
  ['C9', 'past start 07:00 (clock is 08:00)', '07:00', 30, false, 'START_IN_PAST', 'must be in the future'],
  ['C10', 'invalid duration "abc"', '09:00', 'abc', false, 'INVALID_DURATION', 'whole number of minutes'],
  ['C11', 'duration 121 entered as text, as the UI sends it', '09:00', '121', false, 'DURATION_TOO_LONG', 'you entered 121, which is 1 minute over the limit'],
];

let failed = 0;
console.log(`demo clock: ${DAY} ${new Date(NOW).toISOString().slice(11, 16)} UTC, room ${ROOM.id}`);
console.log(`bookings  : ${BOOKINGS.map((b) => `${b.roomId} ${new Date(b.start).toISOString().slice(11, 16)}-${new Date(b.end).toISOString().slice(11, 16)}`).join(' | ')}`);
console.log('');

for (const [id, label, startTime, durationMin, blocked, expected, fragment] of cases) {
  const r = checkRoom({ startTime, durationMin, blocked }, ctx);
  const codeOk = r.reasonCode === expected;
  const msgOk = r.message.includes(fragment);
  const ok = codeOk && msgOk;
  if (!ok) failed += 1;
  console.log(`${id} ${ok ? 'PASS' : 'FAIL'}  ${label}`);
  console.log(`      expected reasonCode : ${expected}  -> ${codeOk ? 'match' : 'MISMATCH'}`);
  console.log(`      observed reasonCode : ${r.reasonCode} (kind=${r.kind}, available=${r.available})`);
  console.log(`      expected in message : "${fragment}"  -> ${msgOk ? 'match' : 'MISMATCH'}`);
  console.log(`      message shown to user: ${r.message}`);
  console.log('');
}

const unchanged = JSON.stringify(BOOKINGS) === before;
if (!unchanged) failed += 1;
console.log(`C12 ${unchanged ? 'PASS' : 'FAIL'}  existing bookings unchanged after all checks (AC5)`);
console.log('');
console.log(failed === 0 ? `ALL ${cases.length + 1} CASES PASS` : `${failed} CASE(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
