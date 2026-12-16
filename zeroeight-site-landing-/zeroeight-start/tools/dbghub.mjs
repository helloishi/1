import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto('http://127.0.0.1:8840/start/?view=short', { waitUntil: 'load' });
console.log(await p.evaluate(() => { const s = document.querySelector('.hub__svg--d'); return JSON.stringify({ exists: !!s, cls: [...document.querySelectorAll('.hub svg')].map(x => x.getAttribute('class')), dots: s && s.querySelectorAll('circle').length, classes: s && [...new Set([...s.querySelectorAll('[class]')].map(e => e.getAttribute('class')))].slice(0, 30), text: s && s.textContent.slice(0, 200) }); }));
process.exit(0);
