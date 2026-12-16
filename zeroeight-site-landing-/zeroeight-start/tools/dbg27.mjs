import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  await p.goto('http://127.0.0.1:8840/start/surveys', { waitUntil: 'load' });
  await p.locator('#builder .svphone').scrollIntoViewIfNeeded();
  await p.click('#builder [data-act="next"]'); await p.waitForTimeout(700);
  console.log(w, await p.evaluate(() => {
    const scr = document.querySelector('#builder .svphone__screen').getBoundingClientRect();
    const sv = document.querySelector('#builder .sv--phone'); const bk = document.querySelector('#builder .sv__back');
    const r = bk.getBoundingClientRect(); const cs = getComputedStyle(sv);
    return JSON.stringify({ scrH: scr.height, svScroll: sv.scrollHeight, svClient: sv.clientHeight, pad: cs.padding, display: cs.display, backBottomGap: Math.round(scr.bottom - r.bottom), backLeft: Math.round(r.left - scr.left), view: getComputedStyle(document.querySelector('#builder .sv__view')).display });
  }));
  await p.close();
}
process.exit(0);
