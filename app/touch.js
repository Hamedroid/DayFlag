// Dragging by touch: press and hold, then move. It sends the same drag events as a mouse does.
let held = null;
const HOLD = 400, EDGE = 60;
const dragEvent = (type, el, p) => el?.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, dataTransfer: held.data }));
function letGo() {
  if (!held) return;
  clearTimeout(held.timer); clearInterval(held.scroll); held.ghost?.remove();
  for (const [type, fn] of Object.entries(held.on)) held.el.removeEventListener(type, fn);
  held = null;
}
function lift() {
  const { src, start } = held, r = src.getBoundingClientRect(), g = src.cloneNode(true);
  held.data = new DataTransfer(); held.up = true; dragEvent('dragstart', src, start);
  g.className += ' ghosted'; g.removeAttribute('id'); Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.append(g); held.ghost = g; held.scroll = setInterval(edgeScroll, 16); android?.haptic();
}
// Holding near an edge scrolls the board or the page.
function edgeScroll() {
  const { x, y } = held.at, under = document.elementFromPoint(x, y);
  const speed = (p, size) => p < EDGE ? -8 : p > size - EDGE ? 8 : 0;
  const board = under?.closest('.board'); if (board) board.scrollLeft += speed(x, innerWidth);
  $('.main').scrollTop += speed(y - $('.main').getBoundingClientRect().top, $('.main').clientHeight);
}
document.addEventListener('touchstart', e => {
  letGo(); const src = e.target.closest?.('[draggable=true]');
  if (!src || e.touches.length > 1 || e.target.matches('input,select')) return;
  const start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  // Listeners go on the touched element, because a redraw can take it off the page during the drag.
  const on = {
    touchmove(e) {
      const p = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if (!held.up) { if (Math.hypot(p.x - start.x, p.y - start.y) > 10) letGo(); return; }
      e.preventDefault(); held.at = p; held.ghost.style.translate = `${p.x - start.x}px ${p.y - start.y}px`;
      dragEvent('dragover', document.elementFromPoint(p.x, p.y), p);
    },
    touchend(e) {
      if (held.up) { e.preventDefault(); const { at, src } = held; dragEvent('drop', document.elementFromPoint(at.x, at.y), at); dragEvent('dragend', src.isConnected ? src : $('#page'), at); }
      letGo();
    },
    touchcancel() { if (held.up) dragEvent('dragend', $('#page'), held.at); letGo(); },
  };
  held = { src, el: e.target, start, at: start, on, timer: setTimeout(lift, HOLD) };
  for (const [type, fn] of Object.entries(on)) held.el.addEventListener(type, fn, { passive: false });
}, { passive: true });
// Some browsers start their own drag or menu on a long press.
document.addEventListener('dragstart', e => { if (held && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
