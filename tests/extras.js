// Run: node tests/extras.js [screenshot folder]  (needs Playwright). Uses a fixed clock.
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2];
(async () => {
  const b = await launch(), errors = [];
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); await c.clock.install({ time: new Date(2026, 11, 26, 10, 0) });
  const p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept('Read more'));
  // Data saved by the first version, under the app's old name, must still load.
  const old = { lists: [{ id: 'inbox', name: 'Inbox' }], tasks: [{ id: 'a', title: 'Old task', date: '2026-12-26', list: 'inbox', subs: [], tags: [] }] };
  await p.goto('file://' + file); await p.evaluate(d => localStorage.setItem('daymark.v1', JSON.stringify(d)), old); await p.reload();
  const add = async s => { await p.fill('#q', s); await p.press('#q', 'Enter'); }, data = () => p.evaluate(() => JSON.parse(localStorage.getItem('dayflag.v1')));
  const titles = () => p.locator('#tasks .open b').allTextContents();
  assert.deepStrictEqual(await titles(), ['Old task']);

  // Repeats: finishing adds the next one, undo takes it back.
  await add('Pay rent every month Jan 31'); await add('Stretch every day');
  await p.click('li:has-text("Stretch") [data-check]'); let d = await data();
  assert.deepStrictEqual(d.tasks.filter(t => t.title === 'Stretch').map(t => [t.date, !!t.done, !!t.repeat]), [['2026-12-26', true, false], ['2026-12-27', false, true]]);
  await p.click('#toast button'); d = await data(); assert.deepStrictEqual(d.tasks.filter(t => t.title === 'Stretch').map(t => [t.date, !!t.done, !!t.repeat]), [['2026-12-26', false, true]]);
  await p.click('.open:has-text("Stretch")'); await p.selectOption('[data-f=unit]', 'week'); await p.fill('[data-f=n]', '2');
  d = await data(); assert.deepStrictEqual(d.tasks.find(t => t.title === 'Stretch').repeat, { n: 2, unit: 'week' });
  await p.fill('[data-f=date]', ''); assert.equal((await data()).tasks.find(t => t.title === 'Stretch').repeat, null); assert(await p.isDisabled('[data-f=unit]'));

  // Calendar: chips, ghosts, adding to a day, dragging.
  await p.click('[data-mode=calendar]'); assert.equal(await p.textContent('#title'), 'December 2026');
  await p.click('[data-day="2026-12-30"] .num'); await add('Dentist 3pm'); d = await data();
  assert.equal(d.tasks.find(t => t.title === 'Dentist').date, '2026-12-30');
  await add('Call bank tomorrow'); assert.equal((await data()).tasks.find(t => t.title === 'Call bank').date, '2026-12-27');
  await add('Haircut'); assert.equal((await data()).tasks.find(t => t.title === 'Haircut').date, '2026-12-30');
  await p.dragAndDrop('.chip:has-text("Haircut")', '[data-day="2026-12-29"]'); assert.equal((await data()).tasks.find(t => t.title === 'Haircut').date, '2026-12-29');
  await p.click('#toast button'); assert.equal((await data()).tasks.find(t => t.title === 'Haircut').date, '2026-12-30');
  await p.click('[data-act=next]'); await p.click('[data-act=next]'); assert.equal(await p.locator('[data-day="2027-02-28"] .ghost').count(), 1);
  await p.click('[data-act=week]'); assert.equal(await p.locator('.cell').count(), 7); await p.click('[data-act=now]'); await p.click('[data-act=month]');
  await p.click('.chip:has-text("Haircut")'); assert.equal(await p.inputValue('[data-f=title]'), 'Haircut');

  // Focus: pause, reload while running, finishing, long break after four.
  await p.click('[data-act=focustask]'); const clock = () => p.textContent('.clock'); assert.equal(await clock(), '25:00');
  await p.click('[data-act=start]'); await p.clock.runFor(60000); assert.match(await clock(), /^(24:0[01]|23:5\d)$/); // redraws twice a second
  await p.click('[data-act=start]'); const paused = await clock(); await p.clock.runFor(60000); assert.equal(await clock(), paused);
  await p.click('[data-act=start]'); await p.reload(); await p.click('[data-mode=focus]'); await p.clock.runFor(24 * 60000 + 3000);
  assert.equal(await p.textContent('.phase'), 'Short break'); d = await data(); assert.deepStrictEqual(d.sessions.map(s => [s.min, s.title]), [[25, 'Haircut']]);
  for (let i = 0; i < 3; i++) { await p.click('[data-act=skip]'); await p.click('[data-act=start]'); await p.clock.fastForward(25 * 60000 + 1000); await p.clock.runFor(1000); }
  assert.equal(await p.textContent('.phase'), 'Long break'); assert.equal((await data()).sessions.length, 4);
  await p.evaluate(() => { window.seen = []; for (const t of ['focusin', 'keydown', 'input', 'change', 'focusout']) document.addEventListener(t, e => seen.push(`${t}:${e.target.dataset?.len || e.target.tagName}:${e.key || e.target.value}`), true); });
  await p.click('[data-len=long]'); await p.keyboard.press('ControlOrMeta+A'); await p.keyboard.type('20'); await p.keyboard.press('Tab');
  await p.waitForFunction(() => document.querySelector('.clock').textContent === '20:00', null, { timeout: 2000 }).catch(async () => { throw new Error('Break length not applied: ' + await p.evaluate(() => JSON.stringify([document.querySelector('.clock').textContent, document.querySelector('[data-len=long]').value, document.hasFocus(), seen]))); });
  if (out) await p.screenshot({ path: out + '/focus.png' });

  // Habits: streak skips days that aren't scheduled (24 Dec 2026 is a Thursday).
  await p.click('[data-mode=habits]'); await p.fill('[name=name]', 'Read'); await p.click('#newhabit button');
  for (const x of ['24', '25']) await p.click(`[data-date="2026-12-${x}"]`); assert.match(await p.textContent('.habit p'), /2 day streak · 2 total/);
  await p.fill('[name=name]', 'Run'); for (const x of [0, 2, 4, 6]) await p.locator(`[name=d][value="${x}"]`).uncheck({ force: true }); await p.click('#newhabit button');
  for (const x of ['23', '25']) await p.click(`.habit:nth-of-type(2) [data-date="2026-12-${x}"]`); assert.match(await p.textContent('.habit:nth-of-type(2) p'), /2 day streak/);
  await p.click('.habit:nth-of-type(1) [data-act=renamehabit]'); assert.equal(await p.textContent('.habit:nth-of-type(1) b'), 'Read more');
  await p.click('.habit:nth-of-type(1) [data-act=delhabit]'); assert.equal(await p.locator('.habit').count(), 1); await p.click('#toast button'); assert.equal(await p.locator('.habit').count(), 2);
  if (out) { await p.screenshot({ path: out + '/habits.png' }); await p.click('[data-mode=calendar]'); await p.clock.runFor(7000); await p.screenshot({ path: out + '/calendar.png' }); }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const m of ['habits', 'focus', 'calendar', 'board', 'matrix', 'plan', 'stats', 'tasks']) { await p.click(`[data-mode=${m}]`); await p.clock.runFor(1000); assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.main').scrollWidth <= 390 && document.querySelector('.rail').scrollWidth <= 390), m + ' overflows'); if (out) await p.screenshot({ path: `${out}/m-${m}.png` }); }
  assert.deepStrictEqual(errors, []); console.log('Extras checks passed'); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1500), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
