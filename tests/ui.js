// Run: node tests/ui.js  (needs Playwright)
const { launch, file } = require('./browser.js'), assert = require('assert'), fs = require('fs');
const url = 'file://' + file, out = process.argv[2];
(async () => {
  const b = await launch(), errors = [];
  const open = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); return p; };
  const add = async (p, s) => { await p.fill('#q', s); await p.press('#q', 'Enter'); };
  const p = await open(1440, 900), titles = () => p.locator('#tasks .open b').allTextContents();
  await add(p, 'Water plants today 11:59pm #home !high'); await add(p, 'Plan budget'); await add(p, 'Send invoice tomorrow');
  assert.deepStrictEqual((await titles()).sort(), ['Plan budget', 'Water plants']);
  await p.click('[data-view=week]'); assert.equal((await titles()).length, 3);
  let name = 'Work'; p.on('dialog', d => d.accept(name)); await p.click('[data-act=newlist]');
  await add(p, 'Write <b>report</b> friday 9am #docs'); assert.deepStrictEqual(await titles(), ['Write <b>report</b>']);
  await p.click('.open'); await p.fill('#addsub input', 'Outline'); await p.press('#addsub input', 'Enter'); await p.fill('#addsub input', 'Draft'); await p.press('#addsub input', 'Enter');
  await p.check('.subs li:first-child [type=checkbox]'); await p.fill('[data-f=notes]', 'Quarterly numbers'); await p.selectOption('[data-f=priority]', '2');
  await p.reload(); await p.fill('#search', 'quarterly'); assert.equal((await titles()).length, 1); assert.match(await p.textContent('.meta'), /1\/2/);
  await p.click('.open'); await p.click('[data-act=deltask]'); assert.equal((await titles()).length, 0); await p.click('#toast button'); assert.equal((await titles()).length, 1);
  await p.click('.nav:has-text("Work")'); name = 'Office'; await p.click('[data-act=rename]'); assert.equal(await p.textContent('#title'), 'Office');
  await p.click('[data-act=dellist]'); assert.equal((await titles()).length, 4); assert.equal(await p.textContent('#title'), 'Inbox'); await p.click('#toast button'); assert.equal(await p.textContent('#title'), 'Office');
  await p.click('[data-view=today]'); await p.locator('#tasks [data-check]').first().click(); assert.equal((await titles()).length, 1);
  await p.click('[data-view=done]'); assert.equal((await titles()).length, 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=export]')]); const f = await dl.path(); assert.equal(JSON.parse(fs.readFileSync(f)).tasks.length, 4);
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await p.waitForSelector('text=Nothing changed');
  const q = await open(390, 844); await q.setInputFiles('#file', f); await q.waitForSelector('text=Restored 4 tasks'); assert.equal(await q.locator('#tasks li').count(), 3);
  assert.equal(await q.evaluate(() => document.documentElement.scrollWidth), 390);
  await q.click('[data-act=menu]'); await q.click('[data-view=week]'); await q.waitForTimeout(6500);
  if (out) { await q.screenshot({ path: out + '/mobile.png' }); await q.click('[data-act=palette]'); await q.fill('#cmdq', 'dark'); await q.press('#cmdq', 'Enter'); await q.click('.open'); await q.screenshot({ path: out + '/mobile-dark.png' });
    await p.click('[data-view=all]'); await p.click('.open:has-text("report")'); await p.waitForTimeout(6500); await p.screenshot({ path: out + '/desktop.png' }); }
  assert.deepStrictEqual(errors, []); console.log('UI checks passed'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
