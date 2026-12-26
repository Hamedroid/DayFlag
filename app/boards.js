// Board (columns per list) and priority matrix.
let boardList = 'inbox';
const QUADS = [[3, 'Urgent and important', 'Do first'], [2, 'Important, not urgent', 'Schedule'], [1, 'Urgent, not important', 'Delegate'], [0, 'Neither', 'Leave for later']];
const zone = (drop, head, tasks, count = tasks.length, add = true) => `<section class="zone" data-drop="${esc(drop)}"><h2>${head}<small>${count}</small></h2>
  <ul>${tasks.map(t => row(t, true)).join('')}</ul>${add ? '<form class="zoneadd"><input placeholder="+ Add a task" aria-label="Add a task here" autocomplete="off"></form>' : ''}</section>`;

function renderBoard() {
  const l = listOf(boardList) || listOf('inbox'); boardList = l.id;
  const mine = db.tasks.filter(t => t.list === l.id), done = mine.filter(t => t.done).sort((a, b) => b.done - a.done);
  $('#title').textContent = 'Board';
  $('#listtools').innerHTML = `<select data-board aria-label="List">${db.lists.map(x => `<option value="${esc(x.id)}" ${x === l ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><button data-act="addcol">Add column</button>`;
  $('#page').innerHTML = `<div class="board">${l.columns.map(c => zone('col:' + c.id, `<span>${esc(c.name)}</span><button data-act="renamecol" aria-label="Rename ${esc(c.name)}" title="Rename">✎</button>${l.columns.length > 1 ? `<button data-act="delcol" aria-label="Delete ${esc(c.name)}" title="Delete">×</button>` : ''}`,
    mine.filter(t => !t.done && colOf(t) === c.id).sort(byDate))).join('')}${zone('done', '<span>Done</span>', done.slice(0, 20), done.length, false)}</div>`;
}
function renderMatrix() {
  $('#title').textContent = 'Priority matrix';
  $('#page').innerHTML = `<div class="matrix">${QUADS.map(([p, name, tip]) => zone('pri:' + p, `<i class="dot p${p}"></i><span>${name}<em>${tip} · ${p ? PRI[p] : 'No'} priority</em></span>`, db.tasks.filter(t => !t.done && !t.someday && t.priority === p).sort(byDate))).join('')}</div>`;
}
function dropOn(t, target, e, zone) {
  if (target === 'time' || target === 'untime') return dropPlan(t, target, e, zone);
  const { done, col, priority } = t, back = () => Object.assign(t, { done, col, priority });
  if (target === 'done') { if (!done) toggle(t); return; }
  const value = target.slice(4);
  if (target.startsWith('pri:')) {
    if (+value === priority) return;
    t.priority = +value; commit(); return toast(`Priority set to ${PRI[t.priority].toLowerCase()}`, back);
  }
  if (!done && colOf(t) === value) return;
  t.done = 0; t.col = value; commit(); toast(`Moved to ${listOf(t.list).columns.find(c => c.id === value).name}`, back);
}
const colFor = b => { const l = listOf(boardList); return [l, l.columns.find(c => 'col:' + c.id === b.closest('[data-drop]').dataset.drop)]; };
Object.assign(ACTS, {
  addcol() { const name = prompt('Name of the new column')?.trim(); if (name) { listOf(boardList).columns.push({ id: uid(), name }); commit(); } },
  renamecol(b) { const [, c] = colFor(b), name = prompt('New name', c.name)?.trim(); if (name) { c.name = name; commit(); } },
  delcol(b) {
    // Tasks keep the old column id, so they show in the first column and Undo puts them back.
    const [l, c] = colFor(b), i = l.columns.indexOf(c); l.columns.splice(i, 1); commit();
    toast(`Column deleted. Its tasks are now in ${l.columns[0].name}.`, () => l.columns.splice(i, 0, c));
  },
});
$('#listtools').addEventListener('change', e => { if ('board' in e.target.dataset) { boardList = e.target.value; selected = null; render(); } });
$('#page').addEventListener('change', e => { if ('check' in e.target.dataset) toggle(db.tasks.find(t => t.id === e.target.closest('li').dataset.id)); });
$('#page').addEventListener('submit', e => {
  if (!e.target.matches('.zoneadd')) return;
  const p = parseQuick(e.target.elements[0].value), drop = e.target.closest('[data-drop]').dataset.drop, board = drop.startsWith('col:');
  if (!p.title) return;
  if (!board) p.priority = +drop.slice(4);
  db.tasks.push(arm({ id: uid(), ...p, notes: '', col: board ? drop.slice(4) : '', list: board ? boardList : 'inbox', done: 0, anchor: 0, created: Date.now(), subs: [] }));
  commit(); document.querySelector(`[data-drop="${CSS.escape(drop)}"] .zoneadd input`).focus();
});
