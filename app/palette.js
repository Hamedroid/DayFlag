// Command bar: Ctrl/Cmd + K. Everything can be reached by typing.
let cmdItems = [], cmdAt = 0, cmdTask = null;
function commands(text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean), hit = s => words.every(w => s.toLowerCase().includes(w)), out = [];
  const add = (name, run, hint = '') => { if (hit(name + ' ' + hint)) out.push({ name, hint, run }); };
  const t = cmdTask;
  if (t) {
    const on = `“${t.title.length > 28 ? t.title.slice(0, 27) + '…' : t.title}”`;
    add('Complete', () => toggle(t), on);
    add('Do today', () => change(t, { date: today() }, 'Moved to today'), on); add('Do tomorrow', () => change(t, { date: nextDay() }, 'Moved to tomorrow'), on);
    add('Park in Someday', () => change(t, { date: '', someday: true }, 'Moved to Someday'), on);
    [3, 2, 1, 0].forEach(p => add(`Priority: ${PRI[p]}`, () => change(t, { priority: p }, 'Priority changed'), on));
    [15, 30, 60, 120].forEach(m => add(`Estimate: ${dur(m)}`, () => change(t, { est: m }, 'Estimate changed'), on));
    db.lists.forEach(l => l.id !== t.list && add(`Move to ${l.name}`, () => change(t, { list: l.id, col: '' }, `Moved to ${l.name}`), on));
  }
  if (words.length) db.tasks.filter(x => !x.done && hit(x.title)).slice(0, 6).forEach(x => out.push({ name: x.title, hint: 'Open task', run: () => { go('all'); if (x.someday) go('someday'); selected = x.id; render(); } }));
  add('Arrange my day', () => { planDay = today(); setMode('plan'); ACTS.arrange(); }, 'Fill free time automatically');
  document.querySelectorAll('.rail [data-mode]').forEach(b => add(b.title, () => setMode(b.dataset.mode), 'Go to'));
  Object.entries(VIEWS).forEach(([v, [n]]) => add(n, () => go(v), 'Go to')); db.lists.forEach(l => add(l.name, () => go(l.id), 'List')); db.filters.forEach(f => add(f.name, () => go('filter:' + f.id), 'Filter'));
  add('New list', ACTS.newlist, 'Create'); add('New filter', ACTS.newfilter, 'Create');
  add('Switch light or dark', ACTS.theme, 'Theme'); add('Download a backup', ACTS.export, 'Export'); add('Restore a backup', ACTS.import, 'Import');
  // Commands that start with what was typed come first; adding a task is always last.
  const first = c => c.name.toLowerCase().startsWith(text.trim().toLowerCase()) ? 0 : 1;
  if (words.length) out.sort((a, b) => first(a) - first(b));
  const p = words.length ? parseQuick(text) : null;
  if (p?.title) out.push({ name: `Add “${p.title}”`, hint: [p.date && dateLabel(p.date), p.time, p.deadline && 'due ' + dateLabel(p.deadline)].filter(Boolean).join(' ') || 'New task', run: () => {
    db.tasks.push(arm({ id: uid(), ...p, notes: '', col: '', list: 'inbox', done: 0, anchor: 0, created: Date.now(), subs: [] })); commit(); toast(p.date ? `Added for ${dateLabel(p.date)}` : p.someday ? 'Added to Someday' : 'Added to Inbox');
  } });
  return out;
}
function drawCommands() {
  cmdItems = commands($('#cmdq').value); cmdAt = Math.max(0, Math.min(cmdAt, cmdItems.length - 1));
  $('#cmdlist').innerHTML = cmdItems.map((c, i) => `<li id="cmd${i}" role="option" aria-selected="${i === cmdAt}" data-i="${i}"><span>${esc(c.name)}</span><small>${esc(c.hint)}</small></li>`).join('');
  $('#cmdq').setAttribute('aria-activedescendant', cmdItems.length ? 'cmd' + cmdAt : ''); $('#cmd' + cmdAt)?.scrollIntoView({ block: 'nearest' });
}
function runCommand(i) { const c = cmdItems[i]; if (!c) return; $('#cmd').close(); c.run(); }
ACTS.palette = () => { cmdTask = db.tasks.find(t => t.id === selected && !t.done) || null; cmdAt = 0; $('#cmdq').value = ''; $('#cmd').showModal(); drawCommands(); $('#cmdq').focus(); };
$('#cmdq').addEventListener('input', () => { cmdAt = 0; drawCommands(); });
$('#cmdq').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = cmdItems.length; if (n) cmdAt = (cmdAt + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; drawCommands(); }
  else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runCommand(cmdAt); }
});
$('#cmdlist').addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) runCommand(+li.dataset.i); });
$('#cmd').addEventListener('click', e => { if (e.target.id === 'cmd') e.target.close(); });
