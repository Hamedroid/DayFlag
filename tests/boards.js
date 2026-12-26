// Run: node tests/boards.js [screenshot folder]  (needs Playwright)
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2];
(async () => {
  const b = await launch(), errors = [], p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
  p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); let name = 'Launch'; p.on('dialog', d => d.accept(name));
  await p.goto('file://' + file);
  const task = async s => (await p.evaluate(() => JSON.parse(localStorage.getItem('dayflag.v1')))).tasks.filter(t => t.title === s);
  const inZone = z => p.locator(`[data-drop="${z}"] .open b`).allTextContents();
  const add = async (z, s) => { await p.fill(`[data-drop="${z}"] .zoneadd input`, s); await p.press(`[data-drop="${z}"] .zoneadd input`, 'Enter'); };
  const drag = (s, z) => p.dragAndDrop(`#page li:has-text("${s}")`, `[data-drop="${z}"] h2`);

  await p.click('[data-act=newlist]'); await p.click('[data-mode=board]'); assert.equal(await p.locator('[data-board] option:checked').textContent(), 'Launch');
  await add('col:todo', 'Write copy tomorrow !high'); await add('col:doing', 'Pick photos'); await add('col:todo', 'Post update every day');
  assert.deepStrictEqual([await inZone('col:todo'), await inZone('col:doing')].map(a => a.sort()), [['Post update', 'Write copy'], ['Pick photos']]);
  await drag('Write copy', 'col:doing'); assert.equal((await task('Write copy'))[0].col, 'doing');
  await p.click('#toast button'); assert.deepStrictEqual((await inZone('col:todo')).sort(), ['Post update', 'Write copy']);
  // Done finishes the task; a repeating one starts again in the first column.
  await drag('Post update', 'col:doing'); await drag('Post update', 'done');
  assert.deepStrictEqual((await task('Post update')).map(t => [!!t.done, t.col]), [[true, 'doing'], [false, '']]); assert.deepStrictEqual(await inZone('done'), ['Post update']);
  await drag('Pick photos', 'done'); await drag('Pick photos', 'col:todo'); assert.equal((await task('Pick photos'))[0].done, 0);
  // Columns
  name = 'Review'; await p.click('[data-act=addcol]'); await p.click('.zone:has(h2:has-text("Doing")) [data-act=delcol]'); assert.equal(await p.locator('.zone').count(), 3);
  await p.click('#toast button'); assert.equal(await p.locator('.zone').count(), 4);
  name = 'In progress'; await p.click('.zone:has(h2:has-text("Doing")) [data-act=renamecol]');
  await p.focus('#page .open:has-text("Pick photos")'); await p.keyboard.press('Enter'); await p.selectOption('[data-f=col]', { label: 'In progress' }); assert.deepStrictEqual(await inZone('col:doing'), ['Pick photos']);
  await p.reload(); await p.click('.nav:has-text("Launch")'); await p.click('[data-mode=board]'); assert.deepStrictEqual(await inZone('col:doing'), ['Pick photos']); assert.equal(await p.locator('.zone').count(), 4);
  if (out) await p.screenshot({ path: out + '/board.png' });
  await p.selectOption('[data-board]', 'inbox'); assert.equal(await p.locator('.zone').count(), 3); assert.equal(await p.locator('#page li').count(), 0);
  // Matrix: moving changes the priority and nothing else.
  await p.click('[data-mode=matrix]'); assert.deepStrictEqual(await inZone('pri:3'), ['Write copy']); const [was] = await task('Write copy');
  await drag('Write copy', 'pri:2'); assert.deepStrictEqual((await task('Write copy'))[0], { ...was, priority: 2 });
  await p.click('#toast button'); assert.deepStrictEqual(await inZone('pri:3'), ['Write copy']);
  await add('pri:1', 'Reply to Ana'); assert.equal((await task('Reply to Ana'))[0].priority, 1);
  await p.click('#page li:has-text("Pick photos") .open'); assert.equal(await p.inputValue('[data-f=title]'), 'Pick photos'); if (out) await p.screenshot({ path: out + '/matrix.png' });
  await p.click('#page li:has-text("Reply to Ana") [data-check]'); assert.deepStrictEqual(await inZone('pri:1'), []);
  await p.setViewportSize({ width: 390, height: 844 }); await p.click('[data-act=close]');
  for (const m of ['matrix', 'board']) { await p.click(`[data-mode=${m}]`); assert(await p.evaluate(() => { const r = document.querySelector('.rail').getBoundingClientRect(), last = document.querySelector('.rail [data-act=palette]').getBoundingClientRect(); return document.querySelector('.main').scrollWidth <= 390 && r.width === 390 && r.height < 70 && last.width >= 30 && last.right <= 390; }), m + ' phone layout'); if (out) { await p.waitForTimeout(m === 'matrix' ? 6500 : 0); await p.screenshot({ path: `${out}/n-${m}.png` }); } }
  assert.deepStrictEqual(errors, []); console.log('Board checks passed'); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
