// In Node (tests) the date helpers come from parse.js; in the page they are already loaded.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./parse.js'), { pad: n => String(n).padStart(2, '0') });
// Filter language and day arranger. No page access, so both can be tested on their own.
function compileFilter(text) {
  const tokens = (text.match(/[&|!()]|[^&|!()]+/g) || []).map(s => s.trim()).filter(Boolean);
  if (!tokens.length) throw new Error('Write what to look for, for example: today | high');
  let i = 0, someday = false;
  const any = () => { let a = all(); while (tokens[i] === '|') { i++; const l = a, r = all(); a = (t, c) => l(t, c) || r(t, c); } return a; };
  const all = () => { let a = one(); while (tokens[i] === '&') { i++; const l = a, r = one(); a = (t, c) => l(t, c) && r(t, c); } return a; };
  const one = () => {
    const k = tokens[i++];
    if (k === '!') { const f = one(); return (t, c) => !f(t, c); }
    if (k === '(') { const f = any(); if (tokens[i++] !== ')') throw new Error('A closing bracket ) is missing.'); return f; }
    if (k === undefined) throw new Error(`Something is missing after ${tokens[tokens.length - 1]}`);
    if ('&|)'.includes(k)) throw new Error(`Something is missing before ${k}`);
    return term(k.toLowerCase().replace(/\s+/g, ' '));
  };
  const plus = (c, n) => iso(addDays(new Date(c.today + 'T00:00'), n)), dates = t => [t.date, t.deadline].filter(Boolean);
  const term = w => {
    const fixed = {
      today: (t, c) => dates(t).includes(c.today), tomorrow: (t, c) => dates(t).includes(plus(c, 1)), overdue: (t, c) => dates(t).some(d => d < c.today),
      'no date': t => !dates(t).length, deadline: t => !!t.deadline, high: t => t.priority === 3, medium: t => t.priority === 2, low: t => t.priority === 1, 'no priority': t => !t.priority,
      repeating: t => !!t.repeat, reminder: t => t.remind !== null, 'no estimate': t => !t.est, someday: t => t.someday,
    };
    if (w === 'someday') someday = true;
    if (Object.hasOwn(fixed, w)) return fixed[w];
    let m;
    if (m = w.match(/^(?:next )?(\d{1,3}) days?$/)) return (t, c) => dates(t).some(d => d >= c.today && d < plus(c, +m[1]));
    if (m = w.match(/^under (\d{1,4}) ?(m|min|mins|minutes|h|hours?)$/)) return t => t.est > 0 && t.est < m[1] * (m[2][0] === 'h' ? 60 : 1);
    if (w[0] === '#' && w[1]) return t => t.tags.includes(w.slice(1));
    if (w[0] === '@' && w[1]) return (t, c) => c.listName(t).toLowerCase() === w.slice(1).trim();
    return t => (t.title + '\n' + t.notes).toLowerCase().includes(w);
  };
  const f = any();
  if (i < tokens.length) throw new Error(tokens[i] === ')' ? 'There is an extra closing bracket )' : `Put & or | before ${tokens[i]}`);
  // Parked tasks stay out unless the filter asks for them.
  return (t, c) => !t.done && (someday || !t.someday) && f(t, c);
}

const toMin = s => s.slice(0, 2) * 60 + +s.slice(3);
const toTime = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
// Fit tasks without a time into the free gaps, most pressing first. Tasks that already have a time never move.
function arrange(tasks, { day, start, end, from = 0 }) {
  const need = t => t.est || 30, busy = tasks.filter(t => t.time).map(t => [toMin(t.time), toMin(t.time) + need(t)]);
  const open = Math.max(start, Math.ceil(from / 15) * 15), placed = [], left = [];
  const urgent = t => t.deadline && t.deadline <= day ? 0 : 1;
  const flex = tasks.filter(t => !t.time).sort((a, b) => urgent(a) - urgent(b) || b.priority - a.priority || (a.deadline || '9999').localeCompare(b.deadline || '9999') || a.created - b.created);
  for (const t of flex) {
    let at = open, hit;
    while (hit = busy.find(([s, e]) => at < e && at + need(t) > s)) at = Math.ceil(hit[1] / 5) * 5;
    if (at + need(t) > end) { left.push(t.id); continue; }
    busy.push([at, at + need(t)]); placed.push({ id: t.id, time: toTime(at) });
  }
  return { placed, left };
}
if (typeof module !== 'undefined') module.exports = { compileFilter, arrange };
