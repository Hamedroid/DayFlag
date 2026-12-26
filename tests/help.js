// Run: node tests/help.js [screenshot folder]  (needs Playwright)
const { launch, file } = require('./browser.js'), assert = require('assert');
const out = process.argv[2];
(async () => {
  const b = await launch(), errors = [], net = [], p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
  p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000); p.on('pageerror', e => errors.push(e.message)); p.on('request', r => /^(file|data|blob):/.test(r.url()) || net.push(r.url())); await p.goto('file://' + file);
  await p.click('#tasks [data-mode=help]'); assert.equal(await p.textContent('#title'), 'Help guide'); const all = await p.locator('.help-page section').count(); assert(all >= 14);
  assert(!/\*\*|`|\\\||<\/?b>/.test(await p.textContent('.help-page')), 'raw formatting is showing'); if (out) await p.screenshot({ path: out + '/help.png' });
  await p.fill('#helpq', 'snooze'); assert.deepStrictEqual(await p.locator('.help-page section:visible h2').allTextContents(), ['Reminders']);
  await p.fill('#helpq', 'zzzz'); assert(await p.isVisible('#helpnone')); await p.fill('#helpq', ''); assert.equal(await p.locator('.help-page section:visible').count(), all);
  await p.click('[data-act=topic]:has-text("Fix a problem")'); assert(await p.locator('.help-page section:last-of-type').evaluate(s => s === document.activeElement));
  await p.click('[data-mode=tasks]'); await p.keyboard.press('?'); assert.equal(await p.textContent('#title'), 'Help guide');
  await p.click('[data-mode=tasks]'); await p.focus('#q'); await p.keyboard.type('Why?'); assert.equal(await p.inputValue('#q'), 'Why?'); await p.keyboard.press('Enter'); assert.equal(await p.locator('#tasks [data-mode=help]').count(), 0);
  await p.setViewportSize({ width: 390, height: 844 }); await p.click('[data-act=palette]'); await p.fill('#cmdq', 'help'); await p.keyboard.press('Enter'); assert.equal(await p.textContent('#title'), 'Help guide');
  assert(await p.evaluate(() => document.querySelector('.main').scrollWidth <= 390 && document.querySelector('.rail').getBoundingClientRect().height < 70)); if (out) await p.screenshot({ path: out + '/m-help.png' });
  for (const m of ['plan', 'calendar', 'board', 'matrix', 'focus', 'habits', 'stats']) await p.click(`[data-mode=${m}]`);
  assert.deepStrictEqual(net, [], 'the guide says nothing is sent over the internet'); assert.deepStrictEqual(errors, []); console.log('Help checks passed'); await b.close();
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split('\n').filter(l => l.includes('tests/'))); process.exit(1); });
