const { test } = require('node:test'), assert = require('node:assert');
const { compileFilter, arrange } = require('../app/query.js');
const T = (title, o = {}) => ({ id: title, title, notes: '', date: '', time: '', deadline: '', est: 0, priority: 0, tags: [], repeat: null, remind: null, someday: false, done: 0, created: 0, list: 'Inbox', ...o });
const tasks = [T('late', { date: '2026-12-20' }), T('now', { date: '2026-12-26', priority: 3, tags: ['home'] }), T('soon', { date: '2026-12-28', priority: 3, list: 'Big Work' }), T('due', { deadline: '2026-12-27', est: 20 }), T('loose', { notes: 'Call the bank' }), T('parked', { someday: true, priority: 3 }), T('finished', { date: '2026-12-26', done: 5 })];
const run = q => { const f = compileFilter(q); return tasks.filter(t => f(t, { today: '2026-12-26', listName: t => t.list })).map(t => t.title).join(); };
for (const [q, want] of Object.entries({
  'overdue': 'late', 'today': 'now', 'tomorrow': 'due', 'next 3 days': 'now,soon,due', 'high': 'now,soon', 'high & !today': 'soon', 'overdue | (next 3 days & high)': 'late,now,soon', 'overdue | next 3 days & high': 'late,now,soon',
  '(overdue | today) & high': 'now', '#home': 'now', '@big work': 'soon', 'under 30 min': 'due', 'no date': 'loose', 'bank': 'loose', 'deadline': 'due', 'someday': 'parked', 'someday & high': 'parked', '!!today': 'now', 'constructor': '' }))
  test(`filter ${q}`, () => assert.equal(run(q), want));
for (const q of ['', '&', 'today &', '(today', 'today)', 'today (high)', '| high', '!']) test(`bad filter "${q}"`, () => assert.throws(() => compileFilter(q), Error));

const day = '2026-12-26', opt = { day, start: 540, end: 720 };
const at = r => Object.fromEntries(r.placed.map(p => [p.id, p.time]));
test('arrange: fills gaps around fixed tasks, most pressing first', () => {
  const r = arrange([T('meeting', { time: '10:00', est: 60 }), T('low', { est: 30, priority: 1 }), T('high', { est: 60, priority: 3 }), T('due', { est: 30, deadline: day })], opt);
  assert.deepEqual(at(r), { due: '09:00', high: '11:00', low: '09:30' }); assert.deepEqual(r.left, []);
});
test('arrange: starts from now, reports what does not fit', () => {
  const r = arrange([T('a', { est: 60, priority: 2 }), T('b', { est: 90 }), T('c', { est: 30 })], { ...opt, from: 607 });
  assert.deepEqual(at(r), { a: '10:15', c: '11:15' }); assert.deepEqual(r.left, ['b']);
});
