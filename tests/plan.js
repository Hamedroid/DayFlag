// Run: node tests/plan.js [screenshot folder]  (needs Playwright). Uses a fixed clock.
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2];
(async () => {
  const b = await launch(), errors = [], c = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  await c.clock.install({ time: new Date(2026, 11, 26, 9, 50) });
  const p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); await p.goto('file://' + file);
  const day = n => new Date(2026, 11, 26 - n, 15).getTime(), base = (title, o) => ({ id: title, title, list: 'inbox', tags: [], subs: [], ...o });
  await p.evaluate(d => localStorage.setItem('dayflag.v1', JSON.stringify(d)), { lists: [], tasks: [base('Leftover', { date: '2026-12-24' }), ...[0, 1, 1, 2, 4, 5, 5, 5, 8, 9, 12].map((n, i) => base('Finished ' + i, { done: day(n) }))], sessions: [0, 1, 1, 3, 6, 10].map(n => ({ at: day(n), min: 25 })) });
  await p.reload();
  const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('dayflag.v1'))), task = async s => (await data()).tasks.find(t => t.title === s);
  const add = async s => { await p.fill('#q', s); await p.press('#q', 'Enter'); }, titles = () => p.locator('#tasks .open b').allTextContents();
  const cmd = async s => { await p.keyboard.press('Control+k'); await p.fill('#cmdq', s); await p.keyboard.press('Enter'); };

  // Plan
  await p.click('[data-mode=plan]'); await add('Team call 11am ~1h'); await add('Write proposal !high ~90m'); await add('Expenses by today ~30m'); await add('Tidy desk');
  assert.match(await p.textContent('.capacity'), /3h 30m planned of 8h[\s\S]*4h 30m free. 1 without an estimate/);
  await p.click('[data-act=carry]'); assert.equal((await task('Leftover')).date, '2026-12-26'); await p.click('#toast button'); assert.equal((await task('Leftover')).date, '2026-12-24');
  await p.click('[data-act=arrange]'); // free: 10:00 to 11:00 and from 12:00
  assert.deepStrictEqual(await Promise.all(['Expenses', 'Team call', 'Write proposal', 'Tidy desk'].map(async s => (await task(s)).time)), ['10:00', '11:00', '12:00', '10:30']);
  await p.click('#toast button'); assert.equal((await task('Tidy desk')).time, ''); assert.equal((await task('Team call')).time, '11:00'); await p.click('[data-act=arrange]');
  await p.dragAndDrop('.block:has-text("Team call")', '.timeline', { sourcePosition: { x: 20, y: 5 }, targetPosition: { x: 200, y: (15 - 9) * 54 + 5 } }); assert.equal((await task('Team call')).time, '15:00');
  await p.dragAndDrop('.block:has-text("Team call")', '.day h2'); assert.equal((await task('Team call')).time, '');
  await p.click('[data-act=arrange]'); if (out) { await p.clock.runFor(7000); await p.screenshot({ path: out + '/plan.png' }); }
  await p.selectOption('[data-hour=end]', '12'); assert.match(await p.textContent('.capacity'), /⚠ 30m too much/); await p.selectOption('[data-hour=end]', '17');

  // Deadline, someday, filters
  await p.click('[data-mode=tasks]'); await p.click('.nav[data-view=inbox]'); await add('Renew passport by Jan 5'); let t = await task('Renew passport'); assert.deepStrictEqual([t.date, t.deadline], ['', '2027-01-05']);
  await add('Learn piano someday'); await p.click('[data-view=all]'); assert(!(await titles()).includes('Learn piano')); await p.click('[data-view=someday]'); assert.deepStrictEqual(await titles(), ['Learn piano']);
  await p.click('.open:has-text("Learn piano")'); await p.click('[data-act=someday]'); assert.equal((await task('Learn piano')).someday, false); await p.click('#toast button'); assert.equal((await task('Learn piano')).someday, true);
  await p.click('[data-act=close]'); await p.click('[data-act=newfilter]'); await p.keyboard.type('Quick wins'); await p.fill('#fq', 'under 45 min & today'); assert.deepStrictEqual(await titles(), ['Expenses']);
  await p.fill('#fq', '(today'); assert.match(await p.textContent('#ferr'), /closing bracket/); await p.fill('#fq', 'deadline | overdue'); assert.deepStrictEqual((await titles()).sort(), ['Expenses', 'Leftover', 'Renew passport']);
  await p.reload(); await p.click('.nav:has-text("Quick wins")'); assert.equal((await titles()).length, 3); if (out) await p.screenshot({ path: out + '/filter.png' });
  await p.click('[data-act=delfilter]'); await p.click('#toast button'); assert.equal(await p.locator('.nav:has-text("Quick wins")').count(), 1);
  // A repeating task keeps the gap between its day and its deadline.
  await cmd('Report every week tomorrow by Dec 29'); await cmd('report'); await cmd('complete'); const reps = (await data()).tasks.filter(t => t.title === 'Report'); assert.deepStrictEqual(reps.map(t => [t.date, t.deadline]), [['2026-12-27', '2026-12-29'], ['2027-01-03', '2027-01-05']]);

  // Command bar
  await p.keyboard.press('Escape'); await cmd('Buy stamps tomorrow'); assert.equal((await task('Buy stamps')).date, '2026-12-27'); await cmd('stamps'); assert.equal(await p.inputValue('[data-f=title]'), 'Buy stamps');
  await cmd('priority high'); assert.equal((await task('Buy stamps')).priority, 3); await cmd('do today'); assert.equal((await task('Buy stamps')).date, '2026-12-26');
  await p.keyboard.press('Control+k'); if (out) await p.screenshot({ path: out + '/palette.png' }); await p.keyboard.press('ArrowUp'); assert.match(await p.textContent('#cmdlist [aria-selected=true]'), /Restore a backup/); await p.keyboard.press('Escape'); assert.equal(await p.inputValue('[data-f=title]'), 'Buy stamps');
  await cmd('statistics'); assert.equal(await task('statistics'), undefined);

  // Statistics and countdowns
  assert.equal(await p.locator('.daybar').count(), 28); assert.match(await p.textContent('.tiles'), /Done today2Done in 7 days9/); await p.hover('.daybar:nth-child(9)'); if (out) await p.screenshot({ path: out + '/stats.png' });
  await p.click('[data-mode=habits]'); for (const [n, d, y] of [['New Year', '2027-01-01', 0], ['Birthday', '1990-12-20', 1], ['Moved in', '2026-12-16', 0]]) { await p.fill('#newcount [name=name]', n); await p.fill('#newcount [name=date]', d); if (y) await p.check('[name=yearly]'); await p.click('#newcount .go'); }
  assert.deepStrictEqual(await p.locator('.countdowns .tile b').allTextContents(), ['6', '359', '10']); if (out) await p.screenshot({ path: out + '/count.png' });

  await p.setViewportSize({ width: 390, height: 844 });
  for (const m of ['plan', 'stats', 'habits', 'tasks']) { await p.click(`[data-mode=${m}]`); await p.clock.runFor(m === 'plan' ? 7000 : 500); assert(await p.evaluate(() => document.querySelector('.main').scrollWidth <= 390 && document.querySelector('.rail').getBoundingClientRect().height < 70), m + ' phone layout'); if (out) await p.screenshot({ path: `${out}/k-${m}.png` }); }
  assert.deepStrictEqual(errors, []); console.log('Plan checks passed'); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
