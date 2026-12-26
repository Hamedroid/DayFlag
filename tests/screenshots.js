// Makes the README images with sample tasks and a fixed date. Run: npm run screenshots
const { launch, file } = require('./browser.js'), path = require('path');
(async () => {
  const b = await launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), dir = path.join(__dirname, '../docs/images/');
  await c.clock.install({ time: new Date(2027, 2, 10, 9, 20) }); const p = await c.newPage(); await p.goto('file://' + file);
  const at = n => { const d = new Date(2027, 2, 10 + n); return `2027-03-${String(d.getDate()).padStart(2, '0')}`; }, done = n => new Date(2027, 2, 10 - n, 15).getTime();
  let i = 0; const t = (title, o = {}) => ({ id: 't' + i++, title, list: 'inbox', tags: [], subs: [], created: i, ...o });
  const tasks = [t('Send the workshop agenda', { date: at(0), time: '10:00', est: 30, priority: 3, list: 'work' }), t('Review the budget', { date: at(0), est: 60, priority: 3, list: 'work', deadline: at(1) }), t('Team check-in', { date: at(0), time: '11:00', est: 45, list: 'work', repeat: { n: 1, unit: 'weekday' } }),
    t('Book train tickets', { date: at(0), est: 15, priority: 2, list: 'trip', tags: ['travel'], subs: ['Compare times', 'Choose seats', 'Save the receipt'].map((title, n) => ({ id: 's' + n, title, done: !n })), notes: 'Window seats if there are any.' }), t('Water the plants', { date: at(0), est: 10, tags: ['home'], repeat: { n: 3, unit: 'day' } }),
    t('Draft the project outline', { date: at(1), est: 90, priority: 3, list: 'work', col: 'doing' }), t('Dentist', { date: at(2), time: '14:00', est: 60 }), t('Pack for the coast', { date: at(9), list: 'trip', est: 45 }), t('Renew passport', { deadline: at(12), priority: 2, list: 'trip' }), t('Collect feedback', { priority: 1, list: 'work' }), t('Choose photos for the site', { priority: 2, list: 'work', col: 'doing' }),
    t('Learn to bake sourdough', { someday: true }), ...[0, 0, 1, 1, 1, 2, 3, 3, 5, 5, 6, 6, 6, 8, 9, 9, 11, 12].map(n => t('Finished', { done: done(n), list: n % 2 ? 'work' : 'inbox', title: ['Reply to Ana', 'Order printer paper', 'Fix the shelf', 'Plan the menu'][n % 4] }))];
  const data = { lists: [{ id: 'work', name: 'Work', color: '#2d7fb8' }, { id: 'trip', name: 'Spring trip', color: '#d9653b' }], tasks, filters: [{ id: 'f', name: 'Quick wins', q: 'under 30 min & !someday' }], sessions: [0, 1, 1, 2, 3, 5, 6, 6, 8, 10, 12].map(n => ({ at: done(n), min: 25 })), theme: 'light' };
  await p.evaluate(d => localStorage.setItem('dayflag.v1', JSON.stringify(d)), data); await p.reload();
  const shot = n => p.screenshot({ path: dir + n + '.png' });
  await p.click('.open:has-text("Book train tickets")'); await shot('tasks'); await p.click('[data-act=close]');
  await p.click('[data-mode=plan]'); await p.click('[data-act=arrange]'); await p.clock.runFor(8000); await shot('plan');
  await p.click('[data-mode=board]'); await p.selectOption('[data-board]', 'work'); await shot('board');
  await p.click('[data-mode=calendar]'); await p.click('[data-act=theme]'); await shot('calendar-dark'); await b.close();
})();
