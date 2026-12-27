// What differs between a browser and the Android app. The app provides DayflagAndroid;
// in a browser it doesn't exist.
const android = globalThis.DayflagAndroid || null;
const store = {
  getItem: k => android ? android.load(k) ?? null : localStorage.getItem(k),
  setItem(k, v) { if (!android) localStorage.setItem(k, v); else if (!android.save(k, v)) throw new Error('not saved'); },
};
// Tells Android what should ring next, so it can do so while Dayflag is closed.
function syncAlarms() {
  if (!android) return;
  const now = Date.now(), items = [];
  for (const t of db.tasks) {
    if (t.done || t.ring) continue;
    const planned = t.remind !== null && t.date ? remindAt(t) : 0, at = t.snooze || (t.fired === planned ? 0 : planned);
    if (at > now) items.push({ id: t.id, title: t.title, text: `${dateLabelAt(t.date, at)} ${t.time}`.trim(), at, wall: !t.snooze });
  }
  const f = db.focus;
  if (f.running && f.endsAt > now) items.push({ id: 'focus', title: f.phase === 'focus' ? 'Focus session finished' : 'Break over', text: f.phase === 'focus' ? 'Time for a break.' : 'Ready to focus?', at: f.endsAt, wall: false });
  android.schedule(JSON.stringify(items));
}
// "Today" must be right on the day it rings, not on the day it was set.
const dateLabelAt = (date, at) => !date ? '' : date === iso(new Date(at)) ? 'Today' : date === iso(addDays(new Date(at), 1)) ? 'Tomorrow' : new Date(date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
// The phone's back button. Returns false when there is nothing left to close, and the app goes away.
function androidBack() {
  if ($('#cmd').open) $('#cmd').close();
  else if (document.body.classList.contains('menu')) document.body.classList.remove('menu');
  else if (selected) ACTS.close();
  else if (mode !== 'tasks') setMode('tasks');
  else return false;
  return true;
}
// Called by Android after the notification permission changes.
function androidChanged() { const t = db.tasks.find(x => x.id === selected); if (t) syncReminder(t); }
