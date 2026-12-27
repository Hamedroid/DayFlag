const KEY = 'dayflag.v1';
const OLD_KEY = 'daymark.v1'; // the app's first name; tasks saved under it still load
const COLORS = ['#1f6f5c', '#d9653b', '#7b5ea7', '#2d7fb8', '#c99a1c', '#b8436a'];
const PRI = ['None', 'Low', 'Medium', 'High'];
const UNITS = ['day', 'weekday', 'week', 'month', 'year'];
const PHASES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
const repeatLabel = r => r.n === 1 || r.unit === 'weekday' ? `Every ${r.unit}` : `Every ${r.n} ${r.unit}s`;
const newColumns = () => [{ id: 'todo', name: 'To do' }, { id: 'doing', name: 'Doing' }];
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => iso(new Date());

let db = clean({ lists: [], tasks: [] });
let mode = 'tasks', view = 'today', selected = null, query = '', toastTimer, saveOk = true;

// Accept only data of the expected shape, from storage or from a backup file.
function clean(d) {
  if (!d || !Array.isArray(d.lists) || !Array.isArray(d.tasks)) throw new Error('not a Dayflag backup');
  const str = v => typeof v === 'string' ? v : '';
  const isDate = v => /^\d{4}-\d\d-\d\d$/.test(v) && iso(new Date(v + 'T00:00')) === v;
  const num = (v, lo, hi, or) => Number.isFinite(v) && v >= lo && v <= hi ? v : or;
  const arr = v => Array.isArray(v) ? v : [];
  const columns = l => {
    const seen = new Set(), c = arr(l?.columns).filter(c => c && str(c.id) && str(c.name) && !seen.has(c.id) && seen.add(c.id)).map(c => ({ id: c.id, name: c.name }));
    return c.length ? c : newColumns();
  };
  const lists = d.lists.filter(l => l && str(l.id) && l.id !== 'inbox').map(l => ({ id: l.id, name: str(l.name) || 'Untitled', color: COLORS.includes(l.color) ? l.color : COLORS[0], columns: columns(l) }));
  lists.unshift({ id: 'inbox', name: 'Inbox', columns: columns(d.lists.find(l => l?.id === 'inbox')) });
  const ids = new Set(lists.map(l => l.id));
  const tasks = d.tasks.filter(t => t && str(t.title)).map(t => ({
    id: str(t.id) || uid(), title: t.title, notes: str(t.notes), col: str(t.col), list: ids.has(t.list) ? t.list : 'inbox',
    date: isDate(t.date) ? t.date : '', time: /^\d\d:\d\d$/.test(t.time) ? t.time : '',
    repeat: isDate(t.date) && UNITS.includes(t.repeat?.unit) ? { n: Math.round(num(t.repeat.n, 1, 99, 1)), unit: t.repeat.unit } : null, anchor: num(t.anchor, 1, 31, 0),
    remind: isDate(t.date) ? num(t.remind, 0, 20160, null) : null, fired: num(t.fired, 0, 8e15, 0), snooze: num(t.snooze, 0, 8e15, 0), ring: t.ring === true,
    deadline: isDate(t.deadline) ? t.deadline : '', est: Math.round(num(t.est, 0, 1440, 0)), someday: t.someday === true && !isDate(t.date),
    priority: [1, 2, 3].includes(t.priority) ? t.priority : 0,
    tags: Array.isArray(t.tags) ? t.tags.filter(str) : [], done: +t.done || 0, created: +t.created || Date.now(),
    subs: Array.isArray(t.subs) ? t.subs.filter(s => s && str(s.title)).map(s => ({ id: str(s.id) || uid(), title: s.title, done: !!s.done })) : [],
  }));
  const habits = arr(d.habits).filter(h => h && str(h.name)).map(h => {
    const days = arr(h.days).filter(x => [0, 1, 2, 3, 4, 5, 6].includes(x));
    return { id: str(h.id) || uid(), name: h.name, color: COLORS.includes(h.color) ? h.color : COLORS[0], days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], log: arr(h.log).filter(isDate) };
  });
  const filters = arr(d.filters).filter(f => f && str(f.id) && str(f.name)).map(f => ({ id: f.id, name: f.name, q: str(f.q) }));
  const countdowns = arr(d.countdowns).filter(c => c && str(c.name) && isDate(c.date)).map(c => ({ id: str(c.id) || uid(), name: c.name, date: c.date, yearly: c.yearly === true }));
  const start = Math.round(num(d.hours?.start, 0, 23, 9)), hours = { start, end: Math.round(num(d.hours?.end, start + 1, 24, Math.max(17, start + 1))) };
  const sessions = arr(d.sessions).filter(s => s && num(s.at, 1, 8e15, 0) && num(s.min, 1, 180, 0)).map(s => ({ at: s.at, min: s.min, title: str(s.title), task: str(s.task) }));
  const f = d.focus || {}, len = { focus: num(f.len?.focus, 1, 180, 25), short: num(f.len?.short, 1, 60, 5), long: num(f.len?.long, 1, 60, 15) };
  const phase = PHASES[f.phase] ? f.phase : 'focus', full = len[phase] * 60000;
  const focus = { len, phase, running: f.running === true && num(f.endsAt, 1, 8e15, 0) > 0, endsAt: num(f.endsAt, 1, 8e15, 0), left: num(f.left, 0, full, full), round: num(f.round, 0, 1e6, 0), task: str(f.task) };
  return { lists, tasks, habits, filters, countdowns, hours, sessions, focus, theme: ['light', 'dark'].includes(d.theme) ? d.theme : '' };
}
function load() {
  let raw = null;
  try { raw = store.getItem(KEY) ?? store.getItem(OLD_KEY); if (raw) db = clean(JSON.parse(raw)); }
  catch (e) {
    try { if (raw) store.setItem(KEY + '.damaged', raw); } catch {}
    toast('Saved data could not be read. A copy was kept.');
  }
}
function save() {
  try { store.setItem(KEY, JSON.stringify(db)); saveOk = true; }
  catch { if (saveOk) toast(`This ${android ? 'phone' : 'browser'} is not saving changes. Download a backup.`); saveOk = false; }
  syncAlarms();
}
function toast(msg, undo) {
  const el = $('#toast'); el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; el.className = 'show';
  if (undo) el.querySelector('button').onclick = () => { undo(); el.className = ''; commit(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.className = '', 6000);
}

const listOf = id => db.lists.find(l => l.id === id);
const colOf = t => { const c = listOf(t.list).columns; return (c.find(x => x.id === t.col) || c[0]).id; };
// The date that matters now: the planned day, unless a deadline has arrived first.
const whenOf = t => t.deadline && (!t.date || (t.deadline <= today() && t.deadline < t.date)) ? t.deadline : t.date;
const dur = m => [m >= 60 && Math.floor(m / 60) + 'h', (m % 60 || !m) && m % 60 + 'm'].filter(Boolean).join(' ');
const filterOf = v => v.startsWith('filter:') && db.filters.find(f => f.id === v.slice(7));
const context = () => ({ today: today(), listName: t => listOf(t.list).name });
function filterTest(f) { try { const ok = compileFilter(f.q), c = context(); return t => ok(t, c); } catch { return () => false; } }
const VIEWS = {
  today: ['Today', '☀', t => !t.done && whenOf(t) && whenOf(t) <= today()],
  week: ['Next 7 days', '▦', t => !t.done && whenOf(t) && whenOf(t) <= iso(addDays(new Date(), 6))],
  all: ['All tasks', '≡', t => !t.done && !t.someday],
  someday: ['Someday', '☾', t => !t.done && t.someday],
  done: ['Completed', '✓', t => !!t.done],
};
const matcher = v => VIEWS[v]?.[2] || (filterOf(v) ? filterTest(filterOf(v)) : null) || (v.startsWith('tag:') ? t => !t.done && t.tags.includes(v.slice(4)) : t => !t.done && t.list === v);
const viewName = () => query ? 'Search results' : VIEWS[view]?.[0] || filterOf(view)?.name || (view.startsWith('tag:') ? '#' + view.slice(4) : listOf(view).name);

function dateLabel(d) {
  const t = today();
  if (d === t) return 'Today';
  if (d === iso(addDays(new Date(), 1))) return 'Tomorrow';
  const x = new Date(d + 'T00:00');
  return x.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', ...(d.slice(0, 4) !== t.slice(0, 4) && { year: 'numeric' }) });
}
const byDate = (a, b) => (whenOf(a) || '9999').localeCompare(whenOf(b) || '9999') || (a.time || '99').localeCompare(b.time || '99') || b.priority - a.priority || a.created - b.created;

function visible() {
  const q = query.toLowerCase();
  const list = db.tasks.filter(q ? t => [t.title, t.notes, ...t.tags.map(x => '#' + x), ...t.subs.map(s => s.title)].join('\n').toLowerCase().includes(q) : matcher(view));
  if (view === 'done' && !q) return list.sort((a, b) => b.done - a.done);
  const s = $('#sort').value;
  return list.sort(s === 'title' ? (a, b) => a.title.localeCompare(b.title) : s === 'priority' ? (a, b) => b.priority - a.priority || byDate(a, b) : byDate);
}
function groupOf(t) {
  if (t.done) return 'Completed';
  if ($('#sort').value === 'priority') return t.priority ? PRI[t.priority] + ' priority' : 'No priority';
  if ($('#sort').value === 'title') return '';
  const d = whenOf(t);
  if (t.someday && view !== 'someday' && !(d && d <= today())) return 'Someday';
  if (!d) return view === 'someday' ? '' : 'No date';
  if (d < today()) return 'Overdue';
  return dateLabel(d);
}

function renderSide() {
  const item = (id, icon, name) => `<button class="nav" data-view="${esc(id)}" ${view === id && !query ? 'aria-current="page"' : ''}>${icon}<span>${esc(name)}</span><small>${id === 'done' ? '' : db.tasks.filter(matcher(id)).length || ''}</small></button>`;
  const tags = [...new Set(db.tasks.filter(t => !t.done).flatMap(t => t.tags))].sort();
  $('#side').innerHTML = ['today', 'week', 'all'].map(v => item(v, `<i>${VIEWS[v][1]}</i>`, VIEWS[v][0])).join('') + item('inbox', '<i>⌂</i>', 'Inbox') + item('someday', '<i>☾</i>', 'Someday')
    + '<h2>Lists <button data-act="newlist" aria-label="New list" title="New list">+</button></h2>'
    + db.lists.slice(1).map(l => item(l.id, `<i class="dot" style="background:${l.color}"></i>`, l.name)).join('')
    + '<h2>Filters <button data-act="newfilter" aria-label="New filter" title="New filter">+</button></h2>' + db.filters.map(f => item('filter:' + f.id, '<i>▽</i>', f.name)).join('')
    + (tags.length ? '<h2>Tags</h2>' + tags.map(t => item('tag:' + t, '<i>#</i>', t)).join('') : '')
    + '<hr>' + item('done', '<i>✓</i>', 'Completed');
}
function renderTasks() {
  document.body.dataset.mode = mode;
  document.querySelectorAll('.rail [data-mode]').forEach(b => b.toggleAttribute('aria-current', b.dataset.mode === mode));
  $('#search').hidden = $('#sort').hidden = mode !== 'tasks';
  if (mode !== 'tasks') return renderExtra();
  renderFilterForm();
  $('#title').textContent = viewName();
  $('#listtools').innerHTML = !query && listOf(view) && view !== 'inbox' ? '<button data-act="rename">Rename</button><button data-act="dellist">Delete list</button>' : !query && filterOf(view) ? '<button data-act="delfilter">Delete filter</button>' : '';
  $('#quick').hidden = view === 'done' || !!query;
  const list = visible(), groups = new Map();
  for (const t of list) { const g = groupOf(t); groups.has(g) ? groups.get(g).push(t) : groups.set(g, [t]); }
  // Search can mix finished and open tasks; finished ones go last.
  const order = [...groups].sort((a, b) => (a[0] === 'Completed') - (b[0] === 'Completed'));
  $('#tasks').innerHTML = order.map(([g, ts]) => `${g ? `<h2 class="${g === 'Overdue' ? 'late' : ''}">${esc(g)} <small>${ts.length}</small></h2>` : ''}<ul>${ts.map(t => row(t)).join('')}</ul>`).join('')
    || `<p class="empty">${query ? 'No tasks match your search.' : view === 'done' ? 'Finished tasks will show up here.' : filterOf(view) ? 'No open tasks match this filter.' : view === 'someday' ? 'Ideas you are not ready to schedule go here. End a new task with the word someday.' : 'Nothing here. Add a task above.'}</p>${db.tasks.length || query ? '' : '<p class="empty"><button data-mode="help" class="link">New here? Open the help guide</button></p>'}`;
}
// Cards can be dragged. They use role=button because Firefox won't drag a real button.
function row(t, card, drag = card) {
  const n = t.subs.length, l = listOf(t.list);
  return `<li class="${t.id === selected ? 'sel ' : ''}${t.done ? 'done' : ''}" data-id="${esc(t.id)}" ${drag ? `data-task="${esc(t.id)}" draggable="true"` : ''}>
    <input type="checkbox" class="p${t.priority}" data-check ${t.done ? 'checked' : ''} aria-label="Complete ${esc(t.title)}">
    ${drag ? '<div role="button" tabindex="0" class="open">' : '<button class="open">'}<b>${esc(t.title)}</b><span class="meta">${l.id !== view && l.id !== 'inbox' ? `<em>${esc(l.name)}</em>` : ''}${n ? `<em>${t.subs.filter(s => s.done).length}/${n}</em>` : ''}${t.repeat ? `<em>↻ ${repeatLabel(t.repeat)}</em>` : ''}${t.remind === null || t.done ? '' : `<em>⏰ ${remindLabel(t, t.remind)}</em>`}${t.deadline && !t.done ? `<em class="${t.deadline < today() ? 'late' : ''}">⚑ Due ${esc(dateLabel(t.deadline))}</em>` : ''}${t.est ? `<em>~${dur(t.est)}</em>` : ''}${t.tags.map(x => `<em>#${esc(x)}</em>`).join('')}</span>${drag ? '</div>' : '</button>'}
    <time class="${!t.done && t.date && t.date < today() ? 'late' : ''}">${t.date ? (t.date === today() && t.time ? '' : dateLabel(t.date)) + ' ' + t.time : ''}</time></li>`;
}
function renderDetail() {
  const t = db.tasks.find(x => x.id === selected), el = $('#detail');
  document.body.classList.toggle('has-detail', !!t);
  if (!t) { el.innerHTML = '<p class="empty">Choose a task to see its details.</p>'; return; }
  el.innerHTML = `<div class="bar"><button data-act="close">← Close</button><span class="grow"></span>${t.done ? '' : `<button data-act="focustask">Focus</button><button data-act="someday">${t.someday ? 'Not someday' : 'Someday'}</button>`}<button data-act="deltask" class="danger">Delete</button></div>
    <textarea data-f="title" class="t" rows="2" aria-label="Title">${esc(t.title)}</textarea>
    <div class="fields">
      <label>Date<input type="date" data-f="date" value="${t.date}"></label>
      <label>Time<input type="time" data-f="time" value="${t.time}" ${t.date ? '' : 'disabled'}></label>
      <label>Deadline<input type="date" data-f="deadline" value="${t.deadline}"></label>
      <label>Estimate (min)<input type="number" min="0" max="1440" step="5" data-f="est" value="${t.est || ''}"></label>
      ${spent(t) ? `<div class="wide spent">${dur(spent(t))} of focus time so far${t.est ? `, of ${dur(t.est)} estimated` : ''}</div>` : ''}
      <label>Priority<select data-f="priority">${PRI.map((p, i) => `<option value="${i}" ${i === t.priority ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>List<select data-f="list">${db.lists.map(l => `<option value="${esc(l.id)}" ${l.id === t.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
      <label>Repeat<select data-f="unit" ${t.date ? '' : 'disabled'}><option value="">Never</option>${UNITS.map(u => `<option value="${u}" ${t.repeat?.unit === u ? 'selected' : ''}>Every ${u}</option>`).join('')}</select></label>
      <label>Repeat interval<input type="number" min="1" max="99" data-f="n" value="${t.repeat?.n || 1}" ${t.repeat && t.repeat.unit !== 'weekday' ? '' : 'disabled'}></label>
      <label class="wide">Reminder<select data-f="remind"></select></label>
      <div class="wide" id="notify"></div>
      <label class="wide">Board column<select data-f="col" ${t.done ? 'disabled' : ''}>${listOf(t.list).columns.map(c => `<option value="${esc(c.id)}" ${c.id === colOf(t) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="wide">Tags<input data-f="tags" value="${esc(t.tags.join(', '))}" placeholder="home, errands"></label></div>
    <h2>Subtasks</h2><ul class="subs">${t.subs.map(s => `<li data-sub="${esc(s.id)}"><input type="checkbox" ${s.done ? 'checked' : ''} aria-label="Complete ${esc(s.title)}"><input class="st" value="${esc(s.title)}" aria-label="Subtask"><button data-act="delsub" aria-label="Remove ${esc(s.title)}">×</button></li>`).join('')}</ul>
    <form id="addsub"><input placeholder="Add a subtask" aria-label="Add a subtask"><button>Add</button></form>
    <label class="notes">Notes<textarea data-f="notes" rows="6">${esc(t.notes)}</textarea></label>`;
  syncReminder(t);
}
function render() { renderSide(); renderTasks(); renderDetail(); renderReminders(); }
function commit() { save(); render(); }

const spent = t => db.sessions.reduce((n, s) => n + (s.task === t.id ? s.min : 0), 0);
// Change a task with Undo, keeping its date, time, repeat and reminder consistent.
function change(t, patch, msg) {
  const old = { ...t }; Object.assign(t, patch);
  if ('date' in patch) { t.anchor = 0; if (t.date) t.someday = false; else { t.time = ''; t.repeat = t.remind = null; } }
  if ('date' in patch || 'time' in patch) arm(t);
  commit(); toast(msg, () => Object.assign(t, old));
}
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function toggle(t) {
  const was = t.done, repeat = t.repeat; t.done = was ? 0 : Date.now(); t.ring = false; t.snooze = 0;
  let next = null;
  if (!was && repeat) {
    // Keep the finished one as history and add the next one due.
    const anchor = t.anchor || +t.date.slice(8); let date = t.date;
    do date = nextDate(date, repeat, anchor); while (date < today());
    next = { ...t, id: uid(), done: 0, date, anchor, col: '', tags: [...t.tags], subs: t.subs.map(s => ({ ...s, id: uid(), done: false })) };
    if (t.deadline) next.deadline = iso(addDays(new Date(date + 'T00:00'), daysBetween(t.date, t.deadline)));
    db.tasks.push(arm(next)); t.repeat = null;
    if (db.focus.task === t.id) db.focus.task = next.id;
  }
  commit();
  toast(was ? 'Task reopened' : next ? `Done. Next: ${dateLabel(next.date)}` : 'Task completed', () => {
    t.done = was; t.repeat = repeat; if (next) { db.tasks = db.tasks.filter(x => x !== next); if (db.focus.task === next.id) db.focus.task = t.id; }
  });
}
const ACTS = {
  menu: () => document.body.classList.toggle('menu'),
  'focus-search'() { if (mode !== 'tasks') go(view); $('#search').focus(); },
  theme() {
    const dark = db.theme ? db.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    db.theme = dark ? 'light' : 'dark'; applyTheme(); save();
  },
  export() {
    if (android) return android.exportFile(`dayflag-${today()}.json`);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    a.download = `dayflag-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import: () => $('#file').click(),
  newlist() {
    const name = prompt('Name of the new list')?.trim(); if (!name) return;
    const l = { id: uid(), name, color: COLORS[(db.lists.length - 1) % COLORS.length], columns: newColumns() }; db.lists.push(l); go(l.id); save();
  },
  rename() { const l = listOf(view), name = prompt('New name', l.name)?.trim(); if (name) { l.name = name; commit(); } },
  dellist() {
    const l = listOf(view), at = db.lists.indexOf(l), moved = db.tasks.filter(t => t.list === l.id);
    moved.forEach(t => t.list = 'inbox'); db.lists.splice(at, 1); go('inbox'); save();
    toast(`List deleted. ${moved.length} task${moved.length === 1 ? '' : 's'} moved to Inbox.`, () => { db.lists.splice(at, 0, l); moved.forEach(t => t.list = l.id); view = l.id; });
  },
  newfilter() { const f = { id: uid(), name: 'New filter', q: 'overdue | (next 3 days & high)' }; db.filters.push(f); go('filter:' + f.id); save(); $('#fname').select(); },
  delfilter() { const f = filterOf(view), i = db.filters.indexOf(f); db.filters.splice(i, 1); go('today'); save(); toast('Filter deleted', () => db.filters.splice(i, 0, f)); },
  someday() { const t = db.tasks.find(x => x.id === selected); t.someday ? change(t, { someday: false }, 'Back in your tasks') : change(t, { date: '', someday: true }, 'Moved to Someday'); },
  close() { selected = null; render(); },
  deltask() {
    const i = db.tasks.findIndex(t => t.id === selected), [t] = db.tasks.splice(i, 1); selected = null; commit();
    toast('Task deleted', () => db.tasks.splice(i, 0, t));
  },
  delsub(b) { const t = db.tasks.find(x => x.id === selected); t.subs = t.subs.filter(s => s.id !== b.closest('li').dataset.sub); commit(); },
};
// The filter editor stays in place while you type; only the results redraw.
function renderFilterForm() {
  const f = !query && filterOf(view), page = $('#page'), key = f ? f.id : '';
  if (page.dataset.filter === undefined || page.dataset.filter !== key) {
    page.dataset.filter = key;
    page.innerHTML = f ? `<div class="filterform"><label>Name<input id="fname" value="${esc(f.name)}"></label><label>Show tasks matching<input id="fq" value="${esc(f.q)}" spellcheck="false" autocapitalize="off"></label></div>
      <p id="ferr" class="late" role="status"></p><details class="help"><summary>What can I write?</summary><p>Combine with <code>&amp;</code> (and), <code>|</code> (or), <code>!</code> (not) and brackets.</p>
      <p><code>today</code> <code>tomorrow</code> <code>overdue</code> <code>next 7 days</code> <code>no date</code> <code>deadline</code> <code>high</code> <code>medium</code> <code>low</code> <code>no priority</code> <code>#tag</code> <code>@list name</code> <code>under 30 min</code> <code>no estimate</code> <code>repeating</code> <code>reminder</code> <code>someday</code>, or any word to search for.</p></details>` : '';
  }
  if (f) { let err = ''; try { compileFilter(f.q); } catch (e) { err = e.message; } $('#ferr').textContent = err; }
}
$('#page').addEventListener('input', e => {
  const f = filterOf(view); if (!f || mode !== 'tasks') return;
  if (e.target.id === 'fname' && e.target.value.trim()) f.name = e.target.value.trim(); else if (e.target.id === 'fq') f.q = e.target.value; else return;
  save(); renderSide(); renderTasks();
});
// New tasks go to the day being looked at in Calendar and Plan.
const addDay = () => mode === 'calendar' ? calDay : mode === 'plan' ? planDay : '';
function go(v) { mode = 'tasks'; view = v; query = $('#search').value = ''; selected = null; document.body.classList.remove('menu'); render(); }
function applyTheme() { db.theme ? document.documentElement.dataset.theme = db.theme : delete document.documentElement.dataset.theme; android?.theme(db.theme); }

document.addEventListener('click', e => {
  const b = e.target.closest('button,[role=button]'); if (!b) return;
  if (b.dataset.mode) setMode(b.dataset.mode);
  else if (b.dataset.act) ACTS[b.dataset.act](b);
  else if (b.dataset.view) go(b.dataset.view);
  else if (b.classList.contains('open')) { selected = b.closest('li').dataset.id; render(); }
});
$('#tasks').addEventListener('change', e => { if ('check' in e.target.dataset) toggle(db.tasks.find(t => t.id === e.target.closest('li').dataset.id)); });
$('#q').addEventListener('input', e => {
  const p = parseQuick(e.target.value, new Date(), e.target.value.trim() ? addDay() : '');
  $('#hint').textContent = [p.date && dateLabel(p.date) + (p.time ? ' ' + p.time : ''), p.repeat && repeatLabel(p.repeat), p.remind !== null && 'Reminder: ' + remindLabel(p, p.remind).toLowerCase(), p.deadline && '⚑ Deadline ' + dateLabel(p.deadline), p.est && '~' + dur(p.est), p.someday && 'Someday', p.priority && PRI[p.priority] + ' priority', ...p.tags.map(t => '#' + t)].filter(Boolean).join(' · ');
});
$('#quick').addEventListener('submit', e => {
  e.preventDefault(); const p = parseQuick($('#q').value, new Date(), addDay());
  if (!p.title) { if ($('#q').value.trim()) $('#hint').textContent = 'Add a few words to name the task.'; return; }
  if (mode === 'tasks' && !p.date && !p.someday && (view === 'today' || view === 'week')) p.date = today();
  if (mode === 'tasks' && view === 'someday' && !p.date) p.someday = true;
  if (mode === 'tasks' && view.startsWith('tag:') && !p.tags.includes(view.slice(4))) p.tags.push(view.slice(4));
  const t = { id: uid(), ...p, notes: '', col: '', list: mode === 'tasks' && listOf(view) ? view : 'inbox', done: 0, anchor: 0, created: Date.now(), subs: [] };
  db.tasks.push(arm(t)); $('#q').value = ''; $('#hint').textContent = ''; commit(); $('#q').focus();
  if (addDay() ? t.date !== addDay() : !matcher(view)(t)) toast(t.date ? `Added for ${dateLabel(t.date)}` : t.someday ? 'Added to Someday' : 'Added to Inbox');
});
function syncRepeat(t) {
  const u = $('[data-f=unit]'), n = $('[data-f=n]');
  u.disabled = !t.date; u.value = t.repeat?.unit || ''; n.disabled = !t.repeat || t.repeat.unit === 'weekday'; n.value = t.repeat?.n || 1;
}
// Typing saves right away; only the other panes redraw, so the cursor stays put.
$('#detail').addEventListener('input', e => {
  const t = db.tasks.find(x => x.id === selected), f = e.target.dataset.f, v = e.target.value;
  if (!t) return;
  if (f === 'title') { if (v.trim()) t.title = v.replace(/\s+/g, ' ').trim(); }
  else if (f === 'notes') t.notes = v;
  else if (f === 'tags') t.tags = [...new Set(v.split(',').map(x => x.trim().replace(/^#/, '').replace(/\s+/g, '-').toLowerCase()).filter(Boolean))];
  else if (f === 'date') { t.date = v; t.anchor = 0; if (v) t.someday = false; else { t.time = ''; t.repeat = t.remind = null; } const x = $('[data-f=time]'); x.disabled = !v; x.value = t.time; syncRepeat(t); syncReminder(t); arm(t); }
  else if (f === 'remind') { t.remind = v === '' ? null : +v; arm(t); syncReminder(t); }
  else if (f === 'unit') { t.repeat = v ? { n: v === 'weekday' ? 1 : t.repeat?.n || 1, unit: v } : null; t.anchor = 0; syncRepeat(t); }
  else if (f === 'n') { if (t.repeat && +v >= 1 && +v <= 99) t.repeat.n = Math.round(+v); }
  else if (f === 'time') { t.time = v; arm(t); syncReminder(t); }
  else if (f === 'deadline') t.deadline = v;
  else if (f === 'est') t.est = Math.max(0, Math.min(1440, Math.round(+v) || 0));
  else if (f === 'priority') t.priority = +v;
  else if (f === 'list') { t.list = v; t.col = ''; $('[data-f=col]').innerHTML = listOf(v).columns.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''); }
  else if (f === 'col') t.col = v;
  else {
    const s = t.subs.find(s => s.id === e.target.closest('li')?.dataset.sub); if (!s) return;
    if (e.target.type === 'checkbox') s.done = e.target.checked; else if (v.trim()) s.title = v.trim();
  }
  save(); renderSide(); renderTasks(); renderReminders();
});
$('#detail').addEventListener('submit', e => {
  e.preventDefault(); const v = e.target.querySelector('input').value.trim(); if (!v) return;
  db.tasks.find(x => x.id === selected).subs.push({ id: uid(), title: v, done: false }); commit(); $('#addsub input').focus();
});
$('#search').addEventListener('input', e => { query = e.target.value.trim(); renderSide(); renderTasks(); });
$('#sort').addEventListener('change', renderTasks);
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const next = clean(JSON.parse(await f.text())), old = db; next.focus.running = false; next.tasks.forEach(arm);
    db = next; applyTheme(); go('all'); save();
    toast(`Restored ${db.tasks.length} tasks and ${db.habits.length} habits, replacing what was here`, () => { db = old; view = 'all'; applyTheme(); });
  } catch { toast('That file is not a Dayflag backup. Nothing changed.'); }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cmd').open ? $('#cmd').close() : ACTS.palette(); return; }
  if ($('#cmd').open) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === 'Escape') { document.body.classList.remove('menu'); if (selected) ACTS.close(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select')) return;
  if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  if (e.key === 'n' && !$('#quick').hidden) { e.preventDefault(); $('#q').focus(); }
});
// Another tab saved: show its changes instead of overwriting them later.
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { load(); if (!VIEWS[view] && !view.startsWith('tag:') && !listOf(view) && !filterOf(view)) view = 'inbox'; applyTheme(); render(); } });
let day = today();
setInterval(() => { if (day !== today()) { day = today(); renderSide(); renderTasks(); } }, 60000);
