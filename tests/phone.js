// Touch dragging, and the page running inside a phone app, with a stand-in for the phone.
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2], touchable = (process.env.BROWSER || 'chromium') === 'chromium'; // only Chromium lets a test send real touches
(async () => {
  const b = await launch(), errors = [];
  const open = async fake => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }); await c.clock.install({ time: new Date(2026, 11, 26, 10, 0) });
    const p = await c.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); if (fake) await p.addInitScript(fake); await p.goto('file://' + file); return p;
  };
  const add = async (p, s) => { await p.fill('#q', s); await p.press('#q', 'Enter'); };

  if (touchable) {
    const p = await open(), cdp = await p.context().newCDPSession(p), data = async s => (await p.evaluate(() => JSON.parse(localStorage.getItem('dayflag.v1')))).tasks.find(t => t.title === s);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const middle = async s => { const r = await p.locator(s).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const drag = async (from, to, hold = 500) => {
      const [x, y] = await middle(from), [X, Y] = await middle(to); await touch('touchStart', x, y); if (hold) await p.clock.runFor(hold);
      for (let i = 1; i <= 5; i++) await touch('touchMove', x + (X - x) * i / 5, y + (Y - y) * i / 5); const ghost = await p.locator('.ghosted').count(); if (out && ghost) await p.screenshot({ path: out + '/m-drag.png' }); await touch('touchEnd'); return ghost;
    };
    await add(p, 'Haircut today 3pm'); await add(p, 'Call Sam today');
    await p.click('[data-mode=calendar]'); await p.locator('#tasks li:has-text("Haircut")').scrollIntoViewIfNeeded();
    assert.equal(await drag('#tasks li:has-text("Haircut") .open', '[data-day="2026-12-29"]'), 1); assert.equal((await data('Haircut')).date, '2026-12-29'); assert.equal(await p.locator('.ghosted').count(), 0);
    await p.click('[data-day="2026-12-26"] .num'); await p.locator('#tasks li:has-text("Call Sam")').scrollIntoViewIfNeeded();
    assert.equal(await drag('#tasks li:has-text("Call Sam") .open', '[data-day="2026-12-29"]', 0), 0, 'a quick swipe scrolls'); assert.equal((await data('Call Sam')).date, '2026-12-26');
    await p.click('[data-mode=matrix]'); await drag('.zone li:has-text("Haircut") .open', '[data-drop="pri:2"] h2'); assert.equal((await data('Haircut')).priority, 2);
    await p.click('#toast button'); assert.equal((await data('Haircut')).priority, 0, 'undo works');
    await p.tap('.zone li:has-text("Haircut") .open'); assert(await p.isVisible('#detail'), 'a tap still opens the task'); await p.click('[data-act=close]');
    await p.click('[data-mode=plan]'); const [x, y] = await middle('.day li:has-text("Call Sam") .open'); await touch('touchStart', x, y); await p.clock.runFor(500);
    // The timeline is below the list on a phone, so hold near the bottom edge until it scrolls into view.
    await touch('touchMove', x, 830); await p.clock.runFor(1500); const t = await p.locator('.timeline').boundingBox(); assert(t.y < 700, 'the page scrolls while dragging'); await touch('touchMove', 200, Math.max(t.y, 80) + 60); await touch('touchEnd');
    assert.match((await data('Call Sam')).time, /^\d\d:\d\d$/); await p.context().close();
  }

  const p = await open(() => {
    const kept = window.kept = {}; window.calls = [];
    window.DayflagAndroid = { load: k => kept[k] ?? null, save(k, v) { kept[k] = v; return true; }, schedule: s => window.alarms = JSON.parse(s), theme: t => calls.push('theme:' + t), haptic() {}, exportFile: n => calls.push(n), notifications: () => window.allowed ? 'granted' : 'default', askNotifications() { window.allowed = true; androidChanged(); } };
  });
  const alarms = () => p.evaluate(() => alarms.map(a => [a.title, a.text, new Date(a.at).toString().slice(4, 21), a.wall])), back = () => p.evaluate(() => androidBack());
  await add(p, 'Meeting tomorrow 11am remind me 10 min before'); await add(p, 'Remind me to call Ana 5pm'); await add(p, 'No reminder today');
  assert.deepStrictEqual((await alarms()).sort(), [['Call Ana', 'Today 17:00', 'Dec 26 2026 17:00', true], ['Meeting', 'Today 11:00', 'Dec 27 2026 10:50', true]]);
  await p.addInitScript(saved => Object.assign(window.kept, saved), await p.evaluate(() => kept)); await p.reload(); assert.equal((await alarms()).length, 2, 'tasks come back from the phone'); assert.equal(await p.evaluate(() => localStorage.length), 0);
  await p.click('li:has-text("Call Ana") .open'); await p.click('[data-act=notify]'); assert.match(await p.textContent('#notify'), /even when Dayflag is closed/);
  assert(await back()); assert(!await p.isVisible('#detail'));
  await p.click('li:has-text("Call Ana") [data-check]'); assert.deepStrictEqual((await alarms()).map(a => a[0]), ['Meeting'], 'a finished task stays quiet');
  await p.click('[data-mode=focus]'); await p.click('[data-act=start]'); assert.deepStrictEqual((await alarms()).find(a => a[0].startsWith('Focus')), ['Focus session finished', 'Time for a break.', 'Dec 26 2026 10:25', false]);
  await p.click('[data-act=start]'); assert.equal((await alarms()).length, 1);
  await p.click('[data-act=palette]'); assert(await back()); assert(!await p.isVisible('#cmd')); assert(await back()); assert.equal(await p.textContent('#title'), 'Today'); assert.equal(await back(), false);
  await p.click('.menu-btn, [data-act=menu]'); assert(await back()); assert.equal(await p.evaluate(() => document.body.classList.contains('menu')), false);
  await p.evaluate(() => { ACTS.export(); ACTS.theme(); }); assert.deepStrictEqual((await p.evaluate(() => calls)).slice(-2), ['dayflag-2026-12-26.json', 'theme:dark']);
  assert.deepStrictEqual(errors, []); console.log(`Phone checks passed${touchable ? '' : ' (touch skipped)'}`); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
