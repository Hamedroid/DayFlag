// Reminders. They ring while Dayflag is open; ones missed while it was closed ring when it opens.
// Loaded last, so it also starts the app.
const MORNING = '09:00'; // when a task has a date but no time
const remindAt = t => new Date(`${t.date}T${t.time || MORNING}`).getTime() - t.remind * 60000;
function remindLabel(t, m) {
  if (!m) return t.time ? 'At the time' : `On the day at ${MORNING}`;
  if (!t.time && m === 1440) return `The day before at ${MORNING}`;
  const [n, unit] = m % 1440 === 0 ? [m / 1440, 'day'] : m % 60 === 0 ? [m / 60, 'hour'] : [m, 'min'];
  return `${n} ${unit}${n > 1 && unit !== 'min' ? 's' : ''} before${t.time ? '' : ' ' + MORNING}`;
}
// Call after a date, time or reminder changes. A moment that has already passed doesn't ring.
function arm(t) {
  t.ring = false; t.snooze = 0;
  const when = t.date && t.remind !== null ? remindAt(t) : 0;
  t.fired = when && when <= Date.now() ? when : 0;
  return t;
}
function syncReminder(t) {
  const s = $('[data-f=remind]'); if (!s) return;
  const opts = t.time ? [0, 5, 10, 30, 60, 1440] : [0, 1440];
  if (t.remind !== null && !opts.includes(t.remind)) opts.push(t.remind);
  s.innerHTML = '<option value="">None</option>' + opts.map(m => `<option value="${m}">${remindLabel(t, m)}</option>`).join('');
  s.value = t.remind ?? ''; s.disabled = !t.date;
  const perm = android ? android.notifications() : 'Notification' in window ? Notification.permission : 'none', late = t.remind !== null && !t.done && !t.ring && !t.snooze && remindAt(t) <= Date.now();
  $('#notify').innerHTML = t.remind === null ? '' : (late ? 'This reminder time has passed. ' : '') + (perm === 'default' ? '<button data-act="notify">Allow system notifications</button>'
    : perm === 'granted' ? (android ? 'Rings even when Dayflag is closed.' : 'Rings while Dayflag is open.') : 'Shows inside Dayflag while it is open. System notifications are off.');
}
function renderReminders() {
  $('#reminders').innerHTML = db.tasks.filter(t => t.ring && !t.done).map(t => `<div class="reminder" data-remind="${esc(t.id)}"><button class="title" data-act="showtask">${esc(t.title)}</button>
    <p>⏰ ${t.date ? esc(dateLabel(t.date)) + ' ' + t.time : ''}</p><div><button data-act="remdone">Complete</button><button data-act="snooze">Snooze 10 min</button><button data-act="dismiss">Dismiss</button></div></div>`).join('');
}
function checkReminders() {
  const now = Date.now(), due = db.tasks.filter(t => !t.done && !t.ring && (t.snooze ? t.snooze <= now : t.remind !== null && t.date && remindAt(t) <= now && t.fired !== remindAt(t)));
  if (!due.length) return;
  for (const t of due) {
    t.ring = true; t.snooze = 0; if (t.remind !== null) t.fired = remindAt(t);
    // The tag stops two open tabs from showing the same notification twice.
    try { if (!android && Notification.permission === 'granted') new Notification(t.title, { body: `${dateLabel(t.date)} ${t.time}`, tag: t.id }).onclick = () => window.focus(); } catch {}
  }
  save(); renderReminders(); chime();
}
const ringing = b => db.tasks.find(t => t.id === b.closest('[data-remind]').dataset.remind);
Object.assign(ACTS, {
  remdone: b => toggle(ringing(b)),
  snooze(b) { const t = ringing(b); t.ring = false; t.snooze = Date.now() + 600000; save(); renderReminders(); toast('Snoozed for 10 minutes'); },
  dismiss(b) { ringing(b).ring = false; save(); renderReminders(); },
  showtask(b) { const t = ringing(b); go('all'); selected = t.id; render(); },
  async notify() { if (android) return android.askNotifications(); try { await Notification.requestPermission(); } catch {} const t = db.tasks.find(x => x.id === selected); if (t) syncReminder(t); },
});
// Browsers only allow sound after the person has clicked or typed something.
for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { try { audio ||= new AudioContext(); } catch {} }, { once: true });
load(); applyTheme(); render(); tick(); checkReminders(); syncAlarms();
setInterval(tick, 500); setInterval(checkReminders, 1000);
