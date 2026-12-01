// Practice #13 — Task 04 evidence: runs the cases the task asks for and prints the
// observed reason code and the exact message the user would see.
// Usage: node scripts/practice13-cases.mjs
import { checkRoom } from '../src/contract.js';
import { NOW, DAY, ROOM, BOOKINGS } from '../src/fixtures.js';

const ctx = { room: ROOM, bookings: BOOKINGS, day: DAY, now: NOW };
const before = JSON.stringify(BOOKINGS);

const cases = [
  ['C1', 'duration 0', '09:00', 0, false, 'DURATION_NOT_POSITIVE'],
  ['C2', 'duration 120 on a free slot (11:00-13:00)', '11:00', 120, false, 'OK'],
  ['C3', 'duration 121 (the change under review)', '09:00', 121, false, 'DURATION_TOO_LONG'],
  ['C4', 'duration 145 (plural over-limit)', '09:00', 145, false, 'DURATION_TOO_LONG'],
  ['C5', 'overlap 10:30 + 30 (booking 10:00-11:00)', '10:30', 30, false, 'OVERLAP'],
  ['C6', 'blocked room 09:00 + 30', '09:00', 30, true, 'ROOM_BLOCKED'],
  ['C7', 'adjacent 11:00 + 60 (touches 11:00 end)', '11:00', 60, false, 'OK'],
  ['C8', 'adjacent 12:00 + 60 (touches 13:00 start)', '12:00', 60, false, 'OK'],
  ['C9', 'past start 07:00 (clock is 08:00)', '07:00', 30, false, 'START_IN_PAST'],
  ['C10', 'invalid duration "abc"', '09:00', 'abc', false, 'INVALID_DURATION'],
];

let failed = 0;
console.log(`demo clock: ${DAY} ${new Date(NOW).toISOString().slice(11, 16)} UTC, room ${ROOM.id}`);
console.log(`bookings  : ${BOOKINGS.map((b) => `${b.roomId} ${new Date(b.start).toISOString().slice(11, 16)}-${new Date(b.end).toISOString().slice(11, 16)}`).join(' | ')}`);
console.log('');

for (const [id, label, startTime, durationMin, blocked, expected] of cases) {
  const r = checkRoom({ startTime, durationMin, blocked }, ctx);
  const ok = r.reasonCode === expected;
  if (!ok) failed += 1;
  console.log(`${id} ${ok ? 'PASS' : 'FAIL'}  ${label}`);
  console.log(`      expected reasonCode : ${expected}`);
  console.log(`      observed reasonCode : ${r.reasonCode} (kind=${r.kind}, available=${r.available})`);
  console.log(`      message shown to user: ${r.message}`);
  console.log('');
}

const unchanged = JSON.stringify(BOOKINGS) === before;
if (!unchanged) failed += 1;
console.log(`C11 ${unchanged ? 'PASS' : 'FAIL'}  existing bookings unchanged after all checks (AC5)`);
console.log('');
console.log(failed === 0 ? `ALL ${cases.length + 1} CASES PASS` : `${failed} CASE(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
