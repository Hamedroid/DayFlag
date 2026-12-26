// Run: node tests/reminders.js [screenshot folder]  (needs Playwright). Uses a fixed clock.
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2], MIN = 60000;
(async () => {
  const b = await launch(), errors = [], c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await c.clock.install({ time: new Date(2026, 11, 26, 10, 0) });
  await c.addInitScript(() => { window.sent = []; window.Notification = class { static permission = 'default'; static async requestPermission() { return this.permission = 'granted'; } constructor(t, o) { sent.push([t, o.tag]); } }; });
  const p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); await p.goto('file://' + file);
  const add = async s => { await p.fill('#q', s); await p.press('#q', 'Enter'); }, cards = () => p.locator('.reminder .title').allTextContents();
  const task = async s => (await p.evaluate(() => JSON.parse(localStorage.getItem('dayflag.v1')))).tasks.filter(t => t.title === s);
  const run = async m => { await p.clock.fastForward(m * MIN); await p.clock.runFor(2000); };

  await add('Remind me to call Sam 10:30am'); await add('Meeting 11am remind me 10 min before'); await add('No reminder 10:20am');
  await run(29); assert.deepStrictEqual(await cards(), []); await run(1); assert.deepStrictEqual(await cards(), ['Call Sam']);
  // Still there after a reload; snooze rings again; dismiss is final.
  await p.reload(); assert.deepStrictEqual(await cards(), ['Call Sam']); await p.click('[data-act=snooze]'); await run(8); assert.deepStrictEqual(await cards(), []);
  await run(3); assert.deepStrictEqual(await cards(), ['Call Sam']); await p.click('[data-act=dismiss]');
  await run(10); assert.deepStrictEqual(await cards(), ['Meeting']); // 10:51
  if (out) { await p.click('.reminder .title'); await p.clock.runFor(7000); await p.screenshot({ path: out + '/reminder.png' }); }
  await p.click('[data-act=remdone]'); assert.deepStrictEqual(await cards(), []); assert((await task('Meeting'))[0].done);
  // Set in the details; permission; changing the time re-arms; a past time stays quiet.
  await p.click('.open:has-text("Call Sam")'); await p.fill('[data-f=time]', '10:00'); await run(1); assert.deepStrictEqual(await cards(), []); assert.match(await p.textContent('#notify'), /has passed/);
  await p.click('[data-act=notify]'); await p.fill('[data-f=time]', '12:00'); await p.selectOption('[data-f=remind]', '30'); await run(39); assert.deepStrictEqual(await cards(), ['Call Sam']); // 11:31
  assert.deepStrictEqual((await p.evaluate(() => sent)).map(x => x[0]), ['Call Sam']);
  await p.fill('[data-f=date]', '2026-12-28'); assert.deepStrictEqual(await cards(), []); await p.fill('[data-f=date]', ''); assert.equal((await task('Call Sam'))[0].remind, null); assert(await p.isDisabled('[data-f=remind]'));
  // Repeating task: the next one has its own reminder.
  await p.click('[data-act=close]'); await add('Vitamins every day 12pm'); await p.click('.open:has-text("Vitamins")'); await p.selectOption('[data-f=remind]', '0'); await run(30);
  assert.deepStrictEqual(await cards(), ['Vitamins']); await p.click('[data-act=remdone]'); await run(23 * 60 + 58); assert.deepStrictEqual(await cards(), []); await run(5); assert.deepStrictEqual(await cards(), ['Vitamins']);
  await p.click('[data-act=dismiss]');
  // No time means 9:00. Missed while closed: rings on opening.
  await add('Passport 2026-12-29'); await p.click('[data-view=all]'); await p.click('.open:has-text("Passport")'); await p.selectOption('[data-f=remind]', '1440');
  await p.goto('about:blank'); await p.clock.fastForward(30 * 60 * MIN); await p.goto('file://' + file); assert.deepStrictEqual(await cards(), ['Passport']);
  await p.setViewportSize({ width: 390, height: 844 }); const box = await p.locator('.reminder').boundingBox(); assert(box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844);
  if (out) await p.screenshot({ path: out + '/n-reminder.png' });
  assert.deepStrictEqual(errors, []); console.log('Reminder checks passed'); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
