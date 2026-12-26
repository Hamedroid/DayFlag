// The guide's examples must do what the guide says.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { parseQuick } = require('../app/parse.js'), { compileFilter } = require('../app/query.js');
const root = path.resolve(__dirname, '..'), md = fs.readFileSync(root + '/docs/GUIDE.md', 'utf8');
const section = t => md.split(/^## /m).find(s => s.startsWith(t)), rows = t => section(t).split('\n').filter(l => l.startsWith('| `')).map(l => l.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim()));
const now = new Date(2026, 11, 26, 8, 0), P = s => parseQuick(s.replaceAll('`', ''), now);
const quick = rows('Add tasks');
test('quick add table has examples', () => assert(quick.length >= 10));
const want = [{ date: '2026-12-27', time: '17:00', priority: 3, tags: ['home'] }, { date: '2026-12-26', time: '09:00' }, { date: '2027-01-09' }, { date: '2027-01-05' }, { repeat: { n: 1, unit: 'weekday' }, time: '09:00' }, { repeat: { n: 3, unit: 'day' } },
  { deadline: '2027-01-01', date: '' }, { date: '2026-12-27', est: 45 }, { est: 120 }, { time: '11:00', remind: 10 }, { time: '17:00', remind: 0 }, { someday: true }];
test('every quick add example is checked', () => assert.equal(quick.length, want.length));
quick.forEach(([input, title], i) => test(`guide: ${input}`, () => { const p = P(input); assert.equal(p.title, title); for (const k in want[i]) assert.deepEqual(p[k], want[i][k], k); }));
for (const d of ['today', 'tomorrow', 'monday', 'next week', 'in 3 days', 'Jan 5', '2027-01-05']) test(`guide date: ${d}`, () => { const p = P('Thing ' + d); assert(p.date); assert.equal(p.title, 'Thing'); });
for (const t of ['5pm', '5:30pm', '17:30']) test(`guide time: ${t}`, () => assert(P('Thing ' + t).time));

const T = o => ({ title: 'x', notes: '', date: '', time: '', deadline: '', est: 0, priority: 0, tags: [], repeat: null, remind: null, someday: false, done: 0, list: 'Inbox', ...o });
const match = { today: { deadline: '2026-12-26' }, tomorrow: { date: '2026-12-27' }, overdue: { date: '2026-12-25' }, 'next 7 days': { date: '2027-01-01' }, 'no date': {}, deadline: { deadline: '2027-05-05' }, high: { priority: 3 }, medium: { priority: 2 }, low: { priority: 1 }, 'no priority': {},
  '#home': { tags: ['home'] }, '@Work': { list: 'Work' }, 'under 30 min': { est: 29 }, 'no estimate': {}, repeating: { repeat: { n: 1, unit: 'day' } }, reminder: { remind: 0 }, someday: { someday: true }, invoice: { notes: 'the Invoice' } };
const words = rows('Filters').flatMap(r => r.join(' ').match(/`[^`]+`/g)).map(s => s.slice(1, -1));
test('every filter word is checked', () => assert.deepEqual([...words].sort(), Object.keys(match).sort()));
const hit = (q, o) => compileFilter(q)(T(o), { today: '2026-12-26', listName: t => t.list });
for (const w of words) test(`guide filter: ${w}`, () => assert(hit(w, match[w])));
for (const l of section('Filters').split('\n').filter(l => l.startsWith('- `'))) test(`guide filter: ${l}`, () => compileFilter(l.match(/`([^`]+)`/)[1]));
test('the app has the current guide', () => assert.equal(new Function(fs.readFileSync(root + '/app/guide.js', 'utf8') + ';return GUIDE')(), md));
