const { test } = require('node:test'), assert = require('node:assert');
const { parseQuick, nextDate } = require('../app/parse.js');
const now = new Date(2026, 11, 26, 12, 0); // a Saturday
const cases = {
  'Pay rent tomorrow 5pm #home !high': ['Pay rent', '2026-12-27', '17:00', ['home'], 3],
  'Buy milk': ['Buy milk', '', '', [], 0],
  'Call Sam at 9am': ['Call Sam', '2026-12-27', '09:00', [], 0],
  'Call Sam 14:30': ['Call Sam', '2026-12-26', '14:30', [], 0],
  'Gym monday': ['Gym', '2026-12-28', '', [], 0],
  'Trip Jan 5': ['Trip', '2027-01-05', '', [], 0],
  'Review in 2 weeks': ['Review', '2027-01-09', '', [], 0],
  'Lunch 12pm': ['Lunch', '2026-12-26', '12:00', [], 0],
  'Party 12am today': ['Party', '2026-12-26', '00:00', [], 0],
  'Oddity 2027-02-31': ['Oddity 2027-02-31', '', '', [], 0],
  'Buy 3 apples and sun cream': ['Buy 3 apples and sun cream', '', '', [], 0],
  'Fix issue#4 !low #a #a': ['Fix issue#4', '', '', ['a'], 1],
  'Stretch every day': ['Stretch', '2026-12-26', '', [], 0, { n: 1, unit: 'day' }],
  'Standup every weekday 9am': ['Standup', '2026-12-28', '09:00', [], 0, { n: 1, unit: 'weekday' }],
  'Bins every other week tomorrow': ['Bins', '2026-12-27', '', [], 0, { n: 2, unit: 'week' }],
  'Yoga every saturday': ['Yoga', '2026-12-26', '', [], 0, { n: 1, unit: 'week' }],
  'Rent every 3 months Jan 31': ['Rent', '2027-01-31', '', [], 0, { n: 3, unit: 'month' }],
  'Remind me to call Sam 5pm': ['Call Sam', '2026-12-26', '17:00', [], 0, null, 0],
  'Flight Jan 5 7am remind me 2 hours before': ['Flight', '2027-01-05', '07:00', [], 0, null, 120],
  'Remind me to breathe': ['Remind me to breathe', '', '', [], 0],
  'Submit report by friday ~2h': ['Submit report', '', '', [], 0, null, null, { deadline: '2027-01-01', est: 120 }],
  'Draft slides tomorrow due Jan 5 for 45 min': ['Draft slides', '2026-12-27', '', [], 0, null, null, { deadline: '2027-01-05', est: 45 }],
  'Learn piano someday': ['Learn piano', '', '', [], 0, null, null, { someday: true }],
  'Wait for 3 friends': ['Wait for 3 friends', '', '', [], 0],
  'Send file by 5pm': ['Send file', '2026-12-26', '17:00', [], 0],
  'Thank everyone': ['Thank everyone', '', '', [], 0],
};
for (const [input, [title, date, time, tags, priority, repeat = null, remind = null, extra = {}]] of Object.entries(cases))
  test(input, () => assert.deepStrictEqual(parseQuick(input, now), { title, date, time, tags, priority, repeat, remind, deadline: '', est: 0, someday: false, ...extra }));
const nexts = [
  ['2026-12-31', 1, 'day', 0, '2027-01-01'], ['2027-01-01', 1, 'weekday', 0, '2027-01-04'], ['2027-01-02', 1, 'weekday', 0, '2027-01-04'],
  ['2026-12-28', 2, 'week', 0, '2027-01-11'], ['2027-01-31', 1, 'month', 31, '2027-02-28'], ['2027-02-28', 1, 'month', 31, '2027-03-31'],
  ['2028-02-29', 1, 'year', 29, '2029-02-28'], ['2031-02-28', 1, 'year', 29, '2032-02-29'],
];
for (const [d, n, unit, a, want] of nexts) test(`${d} +${n} ${unit}`, () => assert.equal(nextDate(d, { n, unit }, a), want));
