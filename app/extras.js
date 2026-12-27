// Calendar, focus timer and habits. Loaded after app.js.
let calDay = today(), calView = 'month', audio = null;
const firstDay = (() => { try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo)?.firstDay ?? 7) % 7; } catch { return 0; } })();
const at = d => new Date(d + 'T00:00');
const weekday = (i, style = 'short') => new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: style }); // 1 Jan 2023 was a Sunday
const weekOrder = [0, 1, 2, 3, 4, 5, 6].map(i => (i + firstDay) % 7);

function setMode(m) {
  if (m === 'tasks') return go(view);
  if (m === 'board' && listOf(view)) boardList = view;
  mode = m; selected = null; query = $('#search').value = ''; document.body.classList.remove('menu'); render();
}
function renderExtra() {
  delete $('#page').dataset.filter; $('#quick').hidden = mode !== 'calendar' && mode !== 'plan'; $('#listtools').innerHTML = ''; $('#tasks').innerHTML = '';
  ({ calendar: renderCalendar, board: renderBoard, matrix: renderMatrix, focus: renderFocus, habits: renderHabits, plan: renderPlan, stats: renderStats, help: renderHelp })[mode]();
}

/* Calendar */
// Future dates of a repeating task that don't exist as tasks yet.
function upcoming(t, from, to) {
  const out = []; if (!t.repeat || t.done || !t.date) return out;
  const start = from > today() ? from : today(), anchor = t.anchor || +t.date.slice(8);
  let d = t.date;
  for (let i = 0; i < 5000 && (d = nextDate(d, t.repeat, anchor)) <= to; i++) if (d >= start) out.push(d);
  return out;
}
function renderCalendar() {
  const sel = at(calDay), month = calView === 'month', first = month ? new Date(sel.getFullYear(), sel.getMonth(), 1) : sel;
  const start = addDays(first, -((first.getDay() - firstDay + 7) % 7));
  const days = Array.from({ length: month ? 42 : 7 }, (_, i) => iso(addDays(start, i))), last = days[days.length - 1];
  const by = Object.fromEntries(days.map(d => [d, []]));
  for (const t of db.tasks) {
    by[t.date]?.push({ t });
    if (t.deadline !== t.date && !t.done) by[t.deadline]?.push({ t, flag: true });
    for (const d of upcoming(t, days[0], last)) by[d].push({ t, ghost: true });
  }
  for (const d of days) by[d].sort((a, b) => !!a.t.done - !!b.t.done || (a.t.time || '').localeCompare(b.t.time || '') || b.t.priority - a.t.priority);
  $('#title').textContent = sel.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  $('#listtools').innerHTML = `<button data-act="prev" aria-label="Previous ${calView}">←</button><button data-act="now">Today</button><button data-act="next" aria-label="Next ${calView}">→</button>
    <button data-act="month" aria-pressed="${month}">Month</button><button data-act="week" aria-pressed="${!month}">Week</button>`;
  const cap = month ? 3 : 99;
  $('#page').innerHTML = `<div class="cal ${calView}">${weekOrder.map(i => `<div class="wd">${weekday(i)}</div>`).join('')}${days.map(d => {
    const items = by[d], n = items.length > cap ? cap - 1 : cap;
    return `<div class="cell ${month && d.slice(0, 7) !== calDay.slice(0, 7) ? 'out ' : ''}${d === calDay ? 'on' : ''}" data-day="${d}"><button class="num ${d === today() ? 'now' : ''}" aria-label="${esc(at(d).toLocaleDateString(undefined, { dateStyle: 'full' }))}, ${items.length} tasks">${+d.slice(8)}</button>${items.slice(0, n).map(({ t, ghost, flag }) =>
      `<div role="button" tabindex="0" class="chip ${ghost ? 'ghost' : ''} ${t.done ? 'done' : ''}" data-task="${esc(t.id)}" ${ghost || flag || t.done ? '' : 'draggable="true"'} style="--c:${listOf(t.list).color || 'var(--accent)'}">${flag ? '⚑' : t.time} ${esc(t.title)}</div>`).join('')}${items.length > n ? `<small>+${items.length - n} more</small>` : ''}</div>`;
  }).join('')}</div>`;
  const list = by[calDay];
  $('#tasks').innerHTML = `<h2>${esc(dateLabel(calDay))} <small>${list.length}</small></h2><ul>${list.map(({ t, ghost }) => ghost
    ? `<li class="ghost" data-id="${esc(t.id)}"><button class="open"><b>↻ ${esc(t.title)}</b><span class="meta">Upcoming repeat</span></button><time>${t.time}</time></li>` : row(t, false, !t.done && t.date === calDay)).join('')}</ul>${list.length ? '' : '<p class="empty">Nothing planned for this day.</p>'}`;
}
function moveCal(n) {
  const d = at(calDay);
  calDay = iso(calView === 'week' ? addDays(d, 7 * n) : new Date(d.getFullYear(), d.getMonth() + n, 1)); renderTasks();
}
$('#page').addEventListener('click', e => {
  const chip = e.target.closest('[data-task]'), cell = e.target.closest('[data-day]');
  if (cell) { calDay = cell.dataset.day; selected = chip ? chip.dataset.task : selected; render(); }
});
let dragged = null, dragOffset = 0;
const dropCell = e => dragged && e.target.closest('.cell,[data-drop]');
$('.main').addEventListener('dragstart', e => { dragged = e.target.dataset?.task || null; dragOffset = e.target.matches?.('.block') ? e.clientY - e.target.getBoundingClientRect().top : 0; if (dragged) { e.dataTransfer.setData('text/plain', dragged); e.dataTransfer.effectAllowed = 'move'; } });
$('.main').addEventListener('dragover', e => { const c = dropCell(e); if (c) { e.preventDefault(); $('#page .drop')?.classList.remove('drop'); c.classList.add('drop'); } });
$('.main').addEventListener('dragend', () => { dragged = null; $('#page .drop')?.classList.remove('drop'); });
$('.main').addEventListener('drop', e => {
  const c = dropCell(e), t = db.tasks.find(x => x.id === dragged); dragged = null; if (!c || !t) return;
  e.preventDefault(); if (c.dataset.drop) return dropOn(t, c.dataset.drop, e, c);
  const { date, anchor } = t; if (date === c.dataset.day) return renderTasks();
  t.date = calDay = c.dataset.day; t.anchor = 0; arm(t); commit(); toast(`Moved to ${dateLabel(t.date)}`, () => { t.date = date; t.anchor = anchor; arm(t); });
});

/* Focus timer. The end time is stored, so reloading or a sleeping tab doesn't lose time. */
const leftMs = () => db.focus.running ? Math.max(0, db.focus.endsAt - Date.now()) : db.focus.left;
const clockText = () => { const s = Math.ceil(leftMs() / 1000); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const setPhase = p => Object.assign(db.focus, { phase: p, running: false, endsAt: 0, left: db.focus.len[p] * 60000 });
function renderFocus() {
  const f = db.focus, open = db.tasks.filter(t => !t.done).sort(byDate), dayOf = s => iso(new Date(s.at));
  const sum = a => a.reduce((n, s) => n + s.min, 0), now = db.sessions.filter(s => dayOf(s) === today()), week = db.sessions.filter(s => dayOf(s) >= iso(addDays(new Date(), -6)));
  const fresh = f.left === f.len[f.phase] * 60000;
  $('#title').textContent = 'Focus';
  $('#page').innerHTML = `<div class="timer"><div class="phase">${PHASES[f.phase]}</div><div class="clock" role="timer">${clockText()}</div>
    <button class="go" data-act="start">${f.running ? 'Pause' : fresh ? 'Start' : 'Resume'}</button> <button data-act="reset">Reset</button>${f.phase === 'focus' ? '' : ' <button data-act="skip">Skip break</button>'}
    <select data-focus="task" aria-label="Task to focus on"><option value="">No task chosen</option>${open.map(t => `<option value="${esc(t.id)}" ${t.id === f.task ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select>
    <div class="lens">${[['focus', 'Focus', 180], ['short', 'Short break', 60], ['long', 'Long break', 60]].map(([k, n, max]) => `<label>${n} (min)<input type="number" min="1" max="${max}" data-len="${k}" value="${f.len[k]}" ${f.running ? 'disabled' : ''}></label>`).join('')}</div></div>
    <div class="stats"><div><b>${sum(now)}</b><span>minutes today</span></div><div><b>${now.length}</b><span>sessions today</span></div><div><b>${sum(week)}</b><span>minutes in 7 days</span></div></div>
    <ul class="log">${db.sessions.slice(-8).reverse().map(s => `<li><span>${esc(s.title || 'Focus session')}</span><span>${s.min} min · ${esc(new Date(s.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</span></li>`).join('')}</ul>`;
}
function chime() {
  if (!audio) return;
  [660, 880].forEach((hz, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .3;
    o.frequency.value = hz; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .5);
  });
}
function finishPhase() {
  const f = db.focus;
  // Another open tab may have finished this same session already.
  try { const saved = JSON.parse(store.getItem(KEY))?.focus; if (saved && saved.endsAt !== f.endsAt) { load(); return render(); } } catch {}
  const was = f.phase;
  if (was === 'focus') {
    db.sessions.push({ at: f.endsAt, min: f.len.focus, title: db.tasks.find(t => t.id === f.task)?.title || '', task: f.task });
    f.round++; setPhase(f.round % 4 ? 'short' : 'long');
  } else setPhase('focus');
  save(); if (mode === 'focus') renderTasks();
  chime(); toast(was === 'focus' ? 'Focus session finished. Time for a break.' : 'Break over. Ready to focus?');
}
function tick() {
  if (db.focus.running && leftMs() <= 0) finishPhase();
  document.title = db.focus.running ? `${clockText()} ${PHASES[db.focus.phase]} · Dayflag` : 'Dayflag';
  const c = $('.clock'); if (c) c.textContent = clockText();
}

/* Habits */
function streak(h) {
  const done = new Set(h.log); let n = 0, d = new Date();
  if (!done.has(iso(d))) d = addDays(d, -1); // today isn't missed until it's over
  for (let i = 0; i < 20000; i++, d = addDays(d, -1)) {
    if (done.has(iso(d))) n++; else if (h.days.includes(d.getDay())) break;
  }
  return n;
}
function renderHabits() {
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), i - 6)));
  $('#title').textContent = 'Habits and countdowns';
  $('#page').innerHTML = `<form class="habitform" id="newhabit"><input name="name" placeholder="New habit, e.g. Read 10 pages" aria-label="New habit" autocomplete="off">
    <fieldset class="dayset" aria-label="Days">${weekOrder.map(i => `<label><input type="checkbox" name="d" value="${i}" checked aria-label="${weekday(i, 'long')}"><span>${weekday(i).slice(0, 2)}</span></label>`).join('')}</fieldset><button class="go">Add</button></form>
    ${db.habits.map(h => { const s = streak(h); return `<div class="habit" data-habit="${esc(h.id)}" style="--c:${h.color}"><div><b>${esc(h.name)}</b><p>${s} day streak · ${h.log.length} total · ${h.days.length === 7 ? 'every day' : weekOrder.filter(i => h.days.includes(i)).map(i => weekday(i)).join(', ')}</p></div>
      <div class="marks">${days.map(d => { const on = h.log.includes(d); return `<button class="mark ${h.days.includes(at(d).getDay()) ? '' : 'off'}" data-act="mark" data-date="${d}" aria-pressed="${on}" aria-label="${esc(h.name)}, ${esc(dateLabel(d))}">${weekday(at(d).getDay())}<i>${on ? '✓' : ''}</i></button>`; }).join('')}</div>
      <div class="tools"><button data-act="renamehabit">Rename</button><button data-act="delhabit">Delete</button></div></div>`; }).join('') || '<p class="empty">No habits yet. Add one above, then tick it off each day.</p>'}${countdownHtml()}`;
}
const habitOf = b => db.habits.find(h => h.id === b.closest('[data-habit]').dataset.habit);
$('#page').addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id !== 'newhabit') return;
  const d = new FormData(e.target), name = d.get('name').trim(), days = d.getAll('d').map(Number);
  if (!name) return; if (!days.length) return toast('Choose at least one day.');
  db.habits.push({ id: uid(), name, days, color: COLORS[db.habits.length % COLORS.length], log: [] }); commit();
});
$('#page').addEventListener('change', e => {
  const f = db.focus, { focus, len } = e.target.dataset;
  if (focus) { f.task = e.target.value; save(); }
  if (len) {
    const v = Math.round(+e.target.value);
    if (v >= 1 && v <= +e.target.max) { f.len[len] = v; if (f.phase === len) f.left = v * 60000; save(); }
    renderTasks();
  }
});

Object.assign(ACTS, {
  prev: () => moveCal(-1), next: () => moveCal(1), now() { calDay = today(); renderTasks(); },
  month() { calView = 'month'; renderTasks(); }, week() { calView = 'week'; renderTasks(); },
  start() {
    const f = db.focus;
    if (f.running) { f.left = leftMs(); f.running = false; f.endsAt = 0; }
    else { f.running = true; f.endsAt = Date.now() + f.left; try { audio ||= new AudioContext(); audio.resume(); } catch {} }
    save(); renderTasks(); tick();
  },
  reset() { setPhase(db.focus.phase); save(); renderTasks(); tick(); },
  skip() { setPhase('focus'); save(); renderTasks(); tick(); },
  focustask() { db.focus.task = selected; save(); setMode('focus'); },
  mark(b) { const h = habitOf(b), d = b.dataset.date; h.log = h.log.includes(d) ? h.log.filter(x => x !== d) : [...h.log, d]; commit(); },
  renamehabit(b) { const h = habitOf(b), n = prompt('New name', h.name)?.trim(); if (n) { h.name = n; commit(); } },
  delhabit(b) { const h = habitOf(b), i = db.habits.indexOf(h); db.habits.splice(i, 1); commit(); toast('Habit deleted', () => db.habits.splice(i, 0, h)); },
});
