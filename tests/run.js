// Runs the browser tests side by side. Run: node tests/run.js
const { spawn } = require('child_process'), path = require('path'), os = require('os');
const queue = ['ui', 'extras', 'boards', 'reminders', 'plan', 'help', 'phone']; let failed = 0;
const next = () => {
  const s = queue.shift(); if (!s) return;
  const p = spawn(process.execPath, [path.join(__dirname, s + '.js')], { stdio: ['ignore', 'pipe', 'pipe'] }), timer = setTimeout(() => p.kill(), 120000); let text = '';
  p.stdout.on('data', d => text += d); p.stderr.on('data', d => text += d);
  p.on('close', code => { clearTimeout(timer); if (code !== 0) failed++; console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${s}: ${text.trim() || 'stopped after 2 minutes'}`); next(); });
};
for (let i = 0; i < Math.max(2, Math.min(6, os.cpus().length)); i++) next();
process.on('exit', () => { if (failed) process.exitCode = 1; });
