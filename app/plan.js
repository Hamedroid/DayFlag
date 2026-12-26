// Plan my day, statistics and countdowns.
let planDay = today();
const PX = 0.9; // timeline pixels per minute
const need = t => t.est || 30;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const nextDay = () => iso(addDays(new Date(), 1));

function estSelect(t) {
  const opts = [0, 15, 30, 45, 60, 90, 120, 180, 240]; if (!opts.includes(t.est)) opts.push(t.est);
  return `<select data-est="${esc(t.id)}" aria-label="Estimate for ${esc(t.title)}">${opts.map(m => `<option value="${m}" ${m === t.est ? 'selected' : ''}>${m ? dur(m) : 'Time?'}</option>`).join('')}</select>`;
}
function renderPlan() {
  if (planDay < today()) planDay = today();
  const isToday = planDay === today(), open = db.tasks.filter(t => !t.done), mine = open.filter(t => t.date === planDay).sort(byDate);
  const late = isToday ? open.filter(t => t.date && t.date < planDay).sort(byDate) : [];
  const soon = iso(addDays(at(planDay), 7));
  const ideas = open.filter(t => !t.someday && t.date !== planDay && (t.date ? t.deadline && t.deadline <= planDay && t.date > planDay : !t.deadline || t.deadline <= soon))
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999') || b.priority - a.priority || a.created - b.created);
  const { start, end } = db.hours, room = (end - start) * 60, used = mine.reduce((n, t) => n + need(t), 0), over = used - room, guess = mine.filter(t => !t.est).length;
  const hourOpts = (from, to, v) => Array.from({ length: to - from + 1 }, (_, i) => from + i).map(h => `<option value="${h}" ${h === v ? 'selected' : ''}>${pad(h)}:00</option>`).join('');
  $('#title').textContent = isToday ? 'Plan today' : 'Plan tomorrow';
  $('#listtools').innerHTML = `<button data-act="plantoday" aria-pressed="${isToday}">Today</button><button data-act="plantomorrow" aria-pressed="${!isToday}">Tomorrow</button><button class="go small" data-act="arrange">Arrange my day</button>`;

  // Timeline. Blocks that overlap sit side by side.
  const timed = mine.filter(t => t.time).map(t => ({ t, s: toMin(t.time), e: Math.min(1440, toMin(t.time) + Math.max(need(t), 25)) })).sort((a, b) => a.s - b.s);
  let group = [], until = -1; const close = () => { const n = Math.max(1, ...group.map(b => b.lane + 1)); group.forEach(b => b.lanes = n); group = []; };
  for (const b of timed) {
    if (b.s >= until) { close(); until = -1; }
    const taken = new Set(group.filter(x => x.e > b.s).map(x => x.lane)); b.lane = 0; while (taken.has(b.lane)) b.lane++;
    group.push(b); until = Math.max(until, b.e);
  }
  close();
  const h0 = Math.min(start, ...timed.map(b => Math.floor(b.s / 60))), h1 = Math.max(end, ...timed.map(b => Math.ceil(b.e / 60)));
  const pos = m => (m - h0 * 60) * PX, now = nowMin();
  $('#page').innerHTML = `<div class="plan"><div class="planlist">
    <div class="capacity ${over > 0 ? 'over' : ''}"><div><b>${dur(used)}</b> planned of ${dur(room)}</div>
      <div class="track" role="meter" aria-label="Time planned" aria-valuemin="0" aria-valuemax="${room}" aria-valuenow="${Math.min(used, room)}" aria-valuetext="${dur(used)} of ${dur(room)}"><i style="width:${Math.min(100, used / room * 100)}%"></i></div>
      <p>${over > 0 ? `<strong>⚠ ${dur(over)} too much.</strong> Move something to another day.` : `${dur(-over)} free.`}${guess ? ` ${guess} without an estimate, counted as 30 min each.` : ''}</p>
      <div class="hours">Working hours <select data-hour="start" aria-label="Day starts">${hourOpts(0, 23, start)}</select> to <select data-hour="end" aria-label="Day ends">${hourOpts(start + 1, 24, end)}</select></div></div>
    ${late.length ? `<h2 class="late">Left over <small>${late.length}</small><button data-act="carry">Move all to today</button></h2>${late.map(t => `<ul class="planrow">${row(t, true)}</ul>`).join('')}` : ''}
    <section class="day" data-drop="untime"><h2>${isToday ? 'Today' : 'Tomorrow'} <small>${mine.length}</small></h2>${mine.map(t => `<ul class="planrow">${row(t, true)}<li class="est">${estSelect(t)}</li></ul>`).join('') || '<p class="empty">Nothing planned yet. Add a task below or pick one.</p>'}</section>
    ${ideas.length ? `<h2>Could do <small>${ideas.length}</small></h2>${ideas.slice(0, 6).map(t => `<ul class="planrow">${row(t, true)}<li class="est"><button data-act="pick" data-id="${esc(t.id)}" aria-label="Add ${esc(t.title)} to this day">+ Add</button></li></ul>`).join('')}` : ''}</div>
    <div class="timeline" data-drop="time" data-from="${h0 * 60}" data-to="${h1 * 60}" style="height:${(h1 - h0) * 60 * PX}px" aria-label="Timeline">
      ${Array.from({ length: h1 - h0 }, (_, i) => `<div class="hour ${h0 + i < start || h0 + i >= end ? 'outside' : ''}" style="top:${i * 60 * PX}px;height:${60 * PX}px"><span>${pad(h0 + i)}:00</span></div>`).join('')}
      ${isToday && now >= h0 * 60 && now <= h1 * 60 ? `<div class="nowline" style="top:${pos(now)}px"></div>` : ''}
      <div class="blocks">${timed.map(b => `<div role="button" tabindex="0" class="block ${b.t.id === selected ? 'sel' : ''}" draggable="true" data-task="${esc(b.t.id)}" data-act="pickblock" style="top:${pos(b.s)}px;height:${(b.e - b.s) * PX - 2}px;left:${b.lane / b.lanes * 100}%;width:calc(${100 / b.lanes}% - 3px);--c:${listOf(b.t.list).color || 'var(--accent)'}"><b>${esc(b.t.title)}</b> ${b.t.time}, ${dur(need(b.t))}</div>`).join('')}</div></div></div>`;
}
function dropPlan(t, target, e, zone) {
  if (target === 'untime') return t.date === planDay && !t.time ? undefined : change(t, { date: planDay, time: '' }, t.date === planDay ? 'Time removed' : `Moved to ${dateLabel(planDay)}`);
  const y = e.clientY - zone.getBoundingClientRect().top - dragOffset, m = Math.round((+zone.dataset.from + y / PX) / 15) * 15;
  const time = toTime(Math.max(+zone.dataset.from, Math.min(zone.dataset.to - 15, m)));
  if (t.date !== planDay || t.time !== time) change(t, t.date === planDay ? { time } : { date: planDay, time }, `Planned for ${time}`);
}
$('#page').addEventListener('change', e => {
  const { est, hour } = e.target.dataset;
  if (est) { db.tasks.find(t => t.id === est).est = +e.target.value; commit(); }
  if (hour) { db.hours[hour] = +e.target.value; if (db.hours.end <= db.hours.start) db.hours.end = db.hours.start + 1; commit(); }
});

/* Statistics */
function bars(title, days, unit, show) {
  const max = Math.max(1, ...days.map(d => d.v)), total = days.reduce((n, d) => n + d.v, 0);
  return `<section class="chart"><h2>${title}</h2>${total ? `<div class="plot"><span class="ymax">${show(max)}</span><div class="bars">${days.map(d => `<div class="daybar" tabindex="0" aria-label="${esc(dateLabel(d.d))}: ${show(d.v)} ${unit}"><i style="height:${d.v / max * 100}%"></i><span class="tip"><b>${show(d.v)}</b> ${unit}<br>${esc(dateLabel(d.d))}</span></div>`).join('')}</div>
    <div class="xs">${days.map(d => `<span>${+d.d.slice(8)}</span>`).join('')}</div></div>
    <details><summary>Show as a table</summary><table><tr><th>Day</th><th>${title}</th></tr>${days.map(d => `<tr><td>${esc(dateLabel(d.d))}</td><td>${show(d.v)}</td></tr>`).join('')}</table></details>` : `<p class="empty">Nothing in the last 14 days yet.</p>`}</section>`;
}
function renderStats() {
  const done = {}, focus = {}, add = (o, ms, n) => { const d = iso(new Date(ms)); o[d] = (o[d] || 0) + n; };
  db.tasks.forEach(t => t.done && add(done, t.done, 1)); db.sessions.forEach(s => add(focus, s.at, s.min));
  const ago = n => iso(addDays(new Date(), -n)), sum = (o, from, to) => { let n = 0; for (let i = from; i < to; i++) n += o[ago(i)] || 0; return n; };
  const last14 = o => Array.from({ length: 14 }, (_, i) => ({ d: ago(13 - i), v: o[ago(13 - i)] || 0 }));
  let run = 0; for (let i = done[ago(0)] ? 0 : 1; done[ago(i)]; i++) run++;
  const week = sum(done, 0, 7), diff = week - sum(done, 7, 14);
  const tile = (v, name, note = '') => `<div class="tile"><span>${name}</span><b>${v}</b><small>${note}</small></div>`;
  $('#title').textContent = 'Statistics';
  $('#page').innerHTML = `<div class="tiles">${tile(done[ago(0)] || 0, 'Done today')}${tile(week, 'Done in 7 days', diff ? `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} than the 7 days before` : 'Same as the 7 days before')}${tile(dur(sum(focus, 0, 7)), 'Focus in 7 days')}${tile(run, run === 1 ? 'Day in a row' : 'Days in a row', 'with something finished')}</div>
    <div class="charts">${bars('Tasks completed', last14(done), 'done', v => v)}${bars('Focus time', last14(focus), 'of focus', dur)}</div>`;
}

/* Countdowns, shown under Habits */
function countdownHtml() {
  const items = db.countdowns.map(c => { let d = c.date; const day = +d.slice(8); if (c.yearly) while (d < today()) d = nextDate(d, { n: 1, unit: 'year' }, day); return { c, d, n: daysBetween(today(), d) }; })
    .sort((a, b) => (a.n < 0) - (b.n < 0) || Math.abs(a.n) - Math.abs(b.n));
  return `<section class="countdowns"><h2>Countdowns</h2><form id="newcount" class="habitform"><input name="name" placeholder="What are you counting down to?" aria-label="Countdown name" autocomplete="off"><input type="date" name="date" aria-label="Countdown date" required><label class="check"><input type="checkbox" name="yearly"> Every year</label><button class="go">Add</button></form>
    <div class="tiles">${items.map(({ c, d, n }) => `<div class="tile" data-count="${esc(c.id)}"><span>${esc(c.name)}</span><b>${n ? Math.abs(n) : 'Today'}</b><small>${n > 0 ? (n === 1 ? 'day to go' : 'days to go') : n < 0 ? (n === -1 ? 'day ago' : 'days ago') : ''} · ${esc(at(d).toLocaleDateString(undefined, { dateStyle: 'medium' }))}</small><button data-act="delcount" aria-label="Delete ${esc(c.name)}">×</button></div>`).join('')}</div></section>`;
}
$('#page').addEventListener('submit', e => {
  if (e.target.id !== 'newcount') return;
  const d = new FormData(e.target), name = d.get('name').trim(); if (!name || !d.get('date')) return toast('Give the countdown a name and a date.');
  db.countdowns.push({ id: uid(), name, date: d.get('date'), yearly: d.has('yearly') }); commit();
});

Object.assign(ACTS, {
  plantoday() { planDay = today(); renderTasks(); }, plantomorrow() { planDay = nextDay(); renderTasks(); },
  pickblock(b) { selected = b.dataset.task; render(); },
  pick(b) { change(db.tasks.find(t => t.id === b.dataset.id), { date: planDay }, `Added to ${dateLabel(planDay).toLowerCase()}`); },
  carry() {
    const moved = db.tasks.filter(t => !t.done && t.date && t.date < today()).map(t => [t, { ...t }]);
    moved.forEach(([t]) => { t.date = today(); t.time = ''; arm(t); }); commit();
    toast(`${moved.length} moved to today`, () => moved.forEach(([t, old]) => Object.assign(t, old)));
  },
  arrange() {
    const { start, end } = db.hours, mine = db.tasks.filter(t => !t.done && t.date === planDay);
    const { placed, left } = arrange(mine, { day: planDay, start: start * 60, end: end * 60, from: planDay === today() ? nowMin() : 0 });
    if (!placed.length) return toast(left.length ? 'No free time left in your working hours for these tasks.' : 'Every task for this day already has a time.');
    const old = placed.map(p => { const t = db.tasks.find(t => t.id === p.id), was = { ...t }; t.time = p.time; arm(t); return [t, was]; });
    commit(); toast(`Arranged ${placed.length} task${placed.length > 1 ? 's' : ''}${left.length ? `. ${left.length} didn't fit` : ''}`, () => old.forEach(([t, was]) => Object.assign(t, was)));
  },
  delcount(b) { const i = db.countdowns.findIndex(c => c.id === b.closest('[data-count]').dataset.count), [c] = db.countdowns.splice(i, 1); commit(); toast('Countdown deleted', () => db.countdowns.splice(i, 0, c)); },
});
