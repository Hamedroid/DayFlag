"""Refresh the in-app guide and bundle app/ into the single file dayflag.html. Run: python3 build.py"""
import json
from pathlib import Path
root = Path(__file__).parent
guide = json.dumps((root / 'docs/GUIDE.md').read_text(), ensure_ascii=False).replace('</', '<\\/')
(root / 'app/guide.js').write_text('// Generated from docs/GUIDE.md by build.py. Do not edit.\nconst GUIDE = ' + guide + ';\n')
h = (root / 'app/index.html').read_text()
h = h.replace('<link rel="stylesheet" href="style.css">', '<style>' + (root / 'app/style.css').read_text() + '</style>')
for f in ('parse', 'query', 'platform', 'app', 'extras', 'boards', 'plan', 'palette', 'guide', 'help', 'touch', 'reminders'):
    h = h.replace(f'<script src="{f}.js"></script>', '<script>' + (root / f'app/{f}.js').read_text() + '</script>')
assert 'src="' not in h and 'href="style' not in h
(root / 'dayflag.html').write_text(h)
