import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('pageerror', e => console.log('ERR', e.stack.split('\n').slice(0, 4).join(' | ')));
await p.goto(process.argv[2] || 'http://127.0.0.1:8840/start/', { waitUntil: 'load' });
await p.waitForTimeout(1500);
for (const s of (process.argv[3] || '').split(',').filter(Boolean)) { await p.click(s); await p.waitForTimeout(500); }
process.exit(0);
