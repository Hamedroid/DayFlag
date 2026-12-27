// Help screen. The text is docs/GUIDE.md, copied into guide.js by build.py.
const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, android ? '$1 ($2)' : '<a href="$2" target="_blank" rel="noopener">$1</a>');
function guideHtml(md) {
  const cells = l => l.replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(c => inline(c.trim().replace(/\u0001/g, '|')));
  return md.trim().split(/\n\n+/).map(block => {
    const lines = block.split('\n');
    if (lines[0][0] === '|') return `<div class="scroll"><table><tr>${cells(lines[0]).map(c => `<th>${c}</th>`).join('')}</tr>${lines.slice(2).map(l => `<tr>${cells(l).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (lines[0].startsWith('- ')) return `<ul>${lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (/^\d+\. /.test(lines[0])) return `<ol>${lines.map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('');
}
const TOPICS = GUIDE.split(/^## /m).slice(1).map((s, i) => { const n = s.indexOf('\n'); return { id: 'help' + i, title: s.slice(0, n).trim(), html: guideHtml(s.slice(n)) }; });
function renderHelp() {
  $('#title').textContent = 'Help guide';
  $('#page').innerHTML = `<div class="help-page"><input type="search" id="helpq" placeholder="Search the guide" aria-label="Search the guide">
    <nav aria-label="Topics">${TOPICS.map(t => `<button data-act="topic" data-to="${t.id}">${esc(t.title)}</button>`).join('')}</nav>
    ${TOPICS.map(t => `<section id="${t.id}" tabindex="-1"><h2>${esc(t.title)}</h2>${t.html}</section>`).join('')}<p class="empty" id="helpnone" hidden>Nothing in the guide matches. Try a shorter word.</p></div>`;
}
$('#page').addEventListener('input', e => {
  if (e.target.id !== 'helpq') return;
  const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let any = false;
  for (const t of TOPICS) {
    const s = document.getElementById(t.id), text = s.textContent.toLowerCase(), ok = words.every(w => text.includes(w)); any ||= ok;
    s.hidden = $(`[data-to=${t.id}]`).hidden = !ok;
  }
  $('#helpnone').hidden = any;
});
ACTS.topic = b => { const s = document.getElementById(b.dataset.to); s.scrollIntoView(); s.focus({ preventScroll: true }); };
document.addEventListener('keydown', e => { if (e.key === '?' && !$('#cmd').open && !e.target.matches('input,textarea,select')) { e.preventDefault(); setMode('help'); } });
