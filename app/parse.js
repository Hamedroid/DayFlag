// Turns "Pay rent tomorrow 5pm #home !high" into a title, date, time, tags and priority.
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Next due date. `anchor` keeps "the 31st" from drifting to the 28th after a short month.
function nextDate(date, { n, unit }, anchor) {
  const [y, m, d] = date.split('-').map(Number), from = new Date(y, m - 1, d);
  if (unit === 'day') return iso(addDays(from, n));
  if (unit === 'week') return iso(addDays(from, 7 * n));
  if (unit === 'weekday') return iso(addDays(from, { 5: 3, 6: 2 }[from.getDay()] || 1));
  const mo = m - 1 + (unit === 'month' ? n : 0), yr = y + (unit === 'year' ? n : 0);
  return iso(new Date(yr, mo, Math.min(anchor || d, new Date(yr, mo + 1, 0).getDate())));
}

// `day` is where a task goes when the text names no day of its own.
function parseQuick(text, now = new Date(), day = '') {

  let s = ` ${text} `, date = '', time = '', priority = 0, repeat = null, deadline = '', est = 0, someday = false;
  const tags = [];
  const take = (re, fn) => {
    const m = s.match(re);
    if (!m || fn(m) === false) return false;
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return true;
  };
  while (take(/\s#([\p{L}\p{N}_-]+)(?=\s)/u, m => { const t = m[1].toLowerCase(); if (!tags.includes(t)) tags.push(t); }));
  take(/\s!(high|medium|med|low)(?=\s)/i, m => { priority = { h: 3, m: 2, l: 1 }[m[1][0].toLowerCase()]; });

  const every = (n, unit) => n > 0 && (repeat = { n, unit });
  take(/\severy\s+(?:(\d{1,2})\s+|(other)\s+)?(weekday|day|week|month|year)s?(?=\s)/i, m => !!every(m[2] ? 2 : +(m[1] ?? 1), m[3].toLowerCase()))
    || take(/\severy\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tue|wed|thu|fri)(?=\s)/i, m => {
      every(1, 'week'); date = iso(addDays(now, (DAYS.indexOf(m[1].slice(0, 3).toLowerCase()) - now.getDay() + 7) % 7));
    });

  const real = (y, mo, d) => { const x = new Date(y, mo, d); return x.getMonth() === mo && x.getDate() === d ? x : null; };
  const rules = [
    [/\s(?:on\s+)?(\d{4})-(\d\d)-(\d\d)(?=\s)/i, m => real(+m[1], m[2] - 1, +m[3])],
    [/\s(today|tonight)(?=\s)/i, () => now],
    [/\s(tomorrow|tmr)(?=\s)/i, () => addDays(now, 1)],
    [/\sin\s+(\d{1,3})\s+(day|week)s?(?=\s)/i, m => addDays(now, m[1] * (m[2].toLowerCase() === 'week' ? 7 : 1))],
    [/\snext\s+week(?=\s)/i, () => addDays(now, 7)],
    [/\s(?:on\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?=\s)/i, m => {
      const mo = MONTHS.indexOf(m[1].toLowerCase());
      const d = real(now.getFullYear(), mo, +m[2]);
      return d && iso(d) < iso(now) ? real(now.getFullYear() + 1, mo, +m[2]) : d;
    }],
    [/\s(?:on\s+|next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tue|wed|thu|fri)(?=\s)/i, m =>
      addDays(now, (DAYS.indexOf(m[1].slice(0, 3).toLowerCase()) - now.getDay() + 7) % 7 || 7)],
  ];
  const find = prefix => {
    let found = '';
    for (const [re, fn] of rules) if (take(new RegExp(prefix + re.source, 'i'), m => { const d = fn(m); if (!d) return false; found = iso(d); })) break;
    return found;
  };
  deadline = find('\\s(?:by|due|deadline)'); // "by Friday" is the last day it can be done, not the day to do it
  if (!date) date = find('');
  // "~30m" or "for 2 hours" is how long it will take.
  take(/\s(?:~\s?|for\s+)(\d{1,3}(?:\.\d)?)\s*(m|mins?|minutes?|h|hrs?|hours?)(?=\s)/i, m => {
    const n = Math.round(m[1] * (m[2][0].toLowerCase() === 'h' ? 60 : 1)); if (n < 1 || n > 1440) return false; est = n;
  });

  take(/\s(?:(?:at|by)\s+)?(\d{1,2})(?::([0-5]\d))?\s?(am|pm)(?=\s)/i, m => {
    if (+m[1] < 1 || +m[1] > 12) return false;
    time = `${pad(m[1] % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0))}:${m[2] || '00'}`;
  }) || take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i, m => { time = `${pad(m[1])}:${m[2]}`; });
  if (day && !date) date = day;
  if (deadline && time && !date) date = deadline;
  if (repeat && !date) {
    let d = time && time < `${pad(now.getHours())}:${pad(now.getMinutes())}` ? addDays(now, 1) : now;
    while (repeat.unit === 'weekday' && d.getDay() % 6 === 0) d = addDays(d, 1);
    date = iso(d);
  }
  if (time && !date) date = iso(time < `${pad(now.getHours())}:${pad(now.getMinutes())}` ? addDays(now, 1) : now);
  if (!date) take(/\ssomeday\s*$/i, () => { someday = true; s += ' '; });
  // "... remind me 10 min before", or "Remind me to ..." for a reminder at the time itself.
  let remind = null;
  if (date) take(/\sremind(?:\s+me)?\s+(\d{1,3})\s*(m|mins?|minutes?|h|hrs?|hours?|d|days?)\s+before(?=\s)/i, m => {
    const n = m[1] * { m: 1, h: 60, d: 1440 }[m[2][0].toLowerCase()];
    if (n > 20160) return false;
    remind = n;
  });
  let title = s.replace(/\s+/g, ' ').trim();
  const asked = date && title.match(/^remind me (?:to )?(.+)/i);
  if (asked) { title = asked[1][0].toUpperCase() + asked[1].slice(1); remind ??= 0; }
  return { title, date, time, tags, priority, repeat, remind, deadline, est, someday };
}
if (typeof module !== 'undefined') module.exports = { parseQuick, nextDate, iso, addDays };
