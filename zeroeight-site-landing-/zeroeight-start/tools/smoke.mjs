// smoke.mjs — simple checks: everything clicks and shows. node smoke.mjs [baseUrl] [chromium|webkit|firefox]
// Relies on data-* attributes and ids, not on copy (copy may change). Run against the one-file build served by host.mjs.
import { chromium, webkit, firefox } from 'playwright';
import fs from 'node:fs';
// the copy the site uses right now (survey answers are clicked by their text)
const COPY = JSON.parse(fs.readFileSync(new URL('./copy/active.json', import.meta.url), 'utf8'));
const FOUND = COPY['survey.found'], YES = COPY['survey.contact'].yes, NO = COPY['survey.contact'].no, QS = COPY['survey.questions'];
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BASE = process.argv[2] || 'http://127.0.0.1:8840/start/';
const ENGINE = process.argv[3] || 'chromium';
const results = [];
const ok = (name, cond, info = '') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
const b = ENGINE === 'webkit' ? await webkit.launch() : ENGINE === 'firefox' ? await firefox.launch() : await chromium.launch({ channel: 'chrome' });

async function page(w, h, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  return p;
}
const vis = (p, sel) => p.locator(sel).first().isVisible();
const inView = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, sel);
const noOverflow = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// walk the guest survey inside `scope` along one path; returns the owner card text
async function survey(p, scope, path) {
  for (const [kind, v] of path) {
    await p.waitForTimeout(350);
    if (kind === 'rate') await p.click(`${scope} [data-rate="${v}"]`);
    if (kind === 'fill') await p.fill(`${scope} [data-contact]`, v);
    if (kind === 'pick') { for (const x of v) await p.click(`${scope} [data-pick="${x}"]`); await p.click(`${scope} [data-act="next"]`); }
    if (kind === 'choose') await p.click(`${scope} [data-choose="${v}"]`);
    if (kind === 'text') { await p.fill(`${scope} [data-text]`, v); await p.click(`${scope} [data-act="next"]`); }
    if (kind === 'next') await p.click(`${scope} [data-act="next"]`);
    if (kind === 'nps') await p.click(`${scope} [data-nps="${v}"]`);
  }
  await p.waitForTimeout(600);
  return (await p.textContent(`${scope} [data-sv-owner]`)) || '';
}

try {
  // ---------- A. Short version, desktop
  {
    const p = await page(1440, 900);
    await p.goto(BASE, { waitUntil: 'load' });
    await p.waitForTimeout(500);
    ok('A1 short version opens first', await p.evaluate(() => document.documentElement.dataset.view) === 'short');
    ok('A2 In short visible, detailed hidden', await vis(p, '#in-short') && !(await vis(p, '#how')));
    ok('A3 toggle marks Short as pressed', await p.getAttribute('.view-switch__btn[data-view-set="short"]', 'aria-pressed') === 'true');
    ok('A4 three cards shown', await p.locator('#in-short .qv__item').count() === 3);
    const t = await p.locator('.qv__item').nth(2).locator('.qv__p').textContent();
    ok('A5 card 03 shows £99, £979 and no VAT', /£99/.test(t) && /£979/.test(t) && !/VAT/.test(t));
    ok('A6 card 02 does not say free', !/free/i.test((await p.locator('.qv__item').nth(1).locator('.qv__p').allTextContents()).join(' ')));
    await p.locator('.hub').scrollIntoViewIfNeeded();
    ok('A6b the hub picture shows: people ask → 08 → more guests', await vis(p, '.hub__svg--d') && await p.locator('.hub__svg--d .hub__mote').count() >= 4 && /More guests find you/.test(await p.textContent('.hub__svg--d')));

    // phone
    await p.locator('.ph').scrollIntoViewIfNeeded();
    ok('A7 phone shows a finished answer', await p.locator('.ph__chat .ph__q').count() === 1 && await p.locator('.ph__chat .ph__tag').count() === 1);
    const lang0 = await p.textContent('[data-ph="lang"]');
    await p.waitForTimeout(6500);
    const lang1 = await p.textContent('[data-ph="lang"]');
    ok('A8 phone moves on to the next question', lang0 !== lang1, `${lang0} → ${lang1}`);
    ok('A9 the matching row lights up', await p.locator('.qs__row.is-on').count() === 1);
    ok('A10 seven rows and seven languages', await p.locator('.qs__row').count() === 7 && await p.locator('[data-ph-lang]').count() === 7);
    await p.click('[data-ph-lang="3"]');
    await p.waitForTimeout(2200);
    ok('A10b tapping German switches the phone', /German/.test(await p.textContent('[data-ph="lang"]')) && await p.getAttribute('[data-ph-lang="3"]', 'aria-pressed') === 'true' && await p.locator('.qs__row.is-on[data-qs-row="3"]').count() === 1);
    await p.click('[data-ph-lang="6"]');
    await p.waitForTimeout(3200);
    ok('A10c tapping Arabic shows the Arabic answer', /Arabic/.test(await p.textContent('[data-ph="lang"]')) && await p.locator('.ph__chat .ph__tag').count() === 1);

    // charts
    await p.locator('[data-gain]').scrollIntoViewIfNeeded();
    await p.waitForTimeout(2800);
    const bars = await p.evaluate(() => [...document.querySelectorAll('.gain__bar')].map(b => b.getBoundingClientRect().height));
    ok('A11 18 bars grown (all taller than 5px)', bars.length === 18 && bars.every(h => h > 5), bars.map(Math.round).join(','));
    await p.locator('.svhome').scrollIntoViewIfNeeded();
    ok('A11b survey on the home page: phone with the survey and a link to the builder', await vis(p, '.svhome [data-survey] .sv__go') && await p.getAttribute('.svhome a.btn', 'href') === 'surveys');
    ok('A11c home survey starts with Instagram and opening hours, no menu card', await p.locator('.svhome .sv__pill').count() === 2 && !(await p.locator('.svhome .sv__new-menu').count()));
    ok('A11d three example numbers instead of bullets', await p.locator('.svhome__stats li').count() === 3);

    // Book a demo
    await p.click('.talk [data-buy="demo"]');
    await p.waitForTimeout(400);
    ok('A12 Book a demo opens the popup', await vis(p, '#modal-buy'));
    ok('A13 popup title is the demo one', /demo/i.test(await p.textContent('[data-buy-title]')));
    const f = p.locator('[data-form="buy"]');
    await f.locator('button[type="submit"]').click();
    ok('A14 empty form shows errors', await p.locator('[data-form="buy"] .field__err:not([hidden])').count() > 0);
    await f.locator('[name="name"]').fill('Test Owner');
    await f.locator('[name="biz"]').fill('Test Café, Peckham');
    await f.locator('[name="email"]').fill('test@example.com');
    await f.locator('[name="phone"]').fill('+44 7000 000000');
    await f.locator('button[type="submit"]').click();
    await p.waitForTimeout(1300);
    ok('A15 demo form sends (demo mode) and thanks', await vis(p, '[data-sent="buy"]') && /time/i.test(await p.textContent('[data-sent="buy"]')));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    ok('A16 Escape closes the popup', !(await vis(p, '#modal-buy')));

    // links
    const wa = await p.$$eval('#in-short a[href*="wa.me"]', as => as.map(a => a.href));
    ok('A17 WhatsApp links go to the right number', wa.length >= 1 && wa.every(h => h.startsWith('https://wa.me/447586533390')), wa.join(' '));
    await p.click('.talk [data-to-form]');
    await p.waitForTimeout(1200);
    ok('A18 Get my free AI check goes to the form', await inView(p, '#hero-biz'));
    await p.click('.talk [data-view-set="full"]');
    await p.waitForTimeout(1200);
    ok('A19 See details opens the detailed version', await p.evaluate(() => document.documentElement.dataset.view) === 'full' && await inView(p, '#how') && /view=full/.test(p.url()));
    await p.click('.view-switch__btn[data-view-set="short"]');
    await p.waitForTimeout(300);
    ok('A20 Short button goes back', await p.evaluate(() => document.documentElement.dataset.view) === 'short');

    // header menus
    await p.evaluate(() => scrollTo(0, 0));
    await p.click('[data-dd="for"]');
    await p.waitForTimeout(250);
    ok('A21 Who it’s for menu opens', await vis(p, '#dd-for'));
    await p.click('#dd-for .dd__item[data-type="cafes"]');
    await p.waitForTimeout(300);
    ok('A22 picking cafés closes the menu and changes words', !(await vis(p, '#dd-for')) && /customers/.test(await p.textContent('[data-bind="qv1"]')));
    await p.click('[data-dd="sol"]');
    await p.waitForTimeout(250);
    const sol = await p.$$eval('#dd-sol a', as => as.map(a => a.getAttribute('href')));
    ok('A23 Solutions menu opens with the survey pages', await vis(p, '#dd-sol') && sol.some(h => /surveys/.test(h)) && sol.some(h => /staff-surveys/.test(h)), sol.join(' '));
    await p.keyboard.press('Escape');

    // hero form
    const hf = p.locator('[data-form="hero"]');
    await hf.locator('button[type="submit"]').click();
    ok('A24 hero form: empty shows errors', await p.locator('[data-form="hero"] .field__err:not([hidden])').count() > 0);
    await hf.locator('[name="biz"]').fill('Test Hotel, Paddington');
    await hf.locator('[name="email"]').fill('test@example.com');
    await hf.locator('button[type="submit"]').click();
    await p.waitForTimeout(1300);
    ok('A25 hero form sends and shows thanks', await vis(p, '[data-sent="hero"]'));
    ok('A26 no page errors (short, desktop)', p.errs.length === 0, p.errs.join(' | '));
    await p.context().close();
  }

  // ---------- B. Detailed version, desktop
  {
    const p = await page(1440, 900);
    await p.goto(BASE + '?view=full', { waitUntil: 'load' });
    await p.waitForTimeout(600);
    ok('B1 ?view=full opens the detailed version', await vis(p, '#how') && await vis(p, '#steps') && await vis(p, '#prices'));
    await p.click('#how [role="tab"][data-type="salons"]');
    await p.waitForTimeout(300);
    ok('B2 type tabs switch', await p.getAttribute('#how [role="tab"][data-type="salons"]', 'aria-selected') === 'true');
    await p.click('#steps [data-open="steps"]');
    await p.waitForTimeout(400);
    ok('B3 Learn more popup opens', await vis(p, '#modal-steps'));
    await p.click('#modal-steps .modal__close');
    await p.waitForTimeout(300);
    ok('B4 Learn more popup closes', !(await vis(p, '#modal-steps')));
    ok('B4b five plans, Big business last', await p.locator('#prices .plan').count() === 5 && await p.locator('#prices .plan:last-child.plan--big').count() === 1);
    for (const [k, re] of [['basic', /£99/], ['listen', /£189/], ['growth', /£489/], ['fixes', /£979/], ['group', /special/i], ['pilot', /£149/]]) {
      await p.click(`#prices [data-buy="${k}"]`);
      await p.waitForTimeout(300);
      const price = await p.textContent('[data-buy-price]');
      ok(`B5 price button ${k} opens the popup with its price`, await vis(p, '#modal-buy') && re.test(price), price);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
    ok('B6 the highlighted card is Check, £99, "Best place to start"', /£99/.test(await p.textContent('.plan--dark .plan__amount')) && /Best place to start/.test(await p.textContent('.plan--dark .plan__badge')) && await p.locator('.plan--dark [data-buy="basic"]').count() === 1);
    ok('B6d no VAT anywhere on the page', !/VAT/.test(await p.evaluate(() => document.documentElement.textContent)));
    ok('B6b Done for you: the £200 is for ads in ChatGPT', /ChatGPT/.test(await p.locator('.plan:has([data-buy="fixes"]) .plan__flag').textContent()));
    ok('B6c each language lists several home cities', (await p.locator('[data-chat="langList"] .model__from').nth(10).textContent()).split(',').length >= 3);
    await p.click('#faq .faq__q >> nth=0');
    await p.waitForTimeout(300);
    ok('B7 FAQ answer opens', await p.getAttribute('#faq .faq__q >> nth=0', 'aria-expanded') === 'true' && await vis(p, '#faq-a-0'));
    await p.click('[data-pilot-toggle]');
    await p.waitForTimeout(500);
    ok('B8 pilot block opens', await vis(p, '#pilot-more'));
    await p.click('.car__tab[data-slide="2"]');
    await p.waitForTimeout(600);
    const own = await survey(p, '#slide-2', [['next'], ['choose', FOUND[0]], ['rate', 2], ['pick', ['Long wait']], ['text', 'Waited 20 minutes.'], ['choose', NO], ['nps', 3]]);
    ok('B8b pilot survey: unhappy path ends with an alert for the team', own.includes(COPY['owner.labels'].alert) && /Long wait/.test(own) && own.includes(COPY['owner.labels'].callback) && /unlikely to recommend/.test(own), own.slice(0, 160));
    ok('B8c the slides stay on the survey while it is used', await p.getAttribute('.car__tab[data-slide="2"]', 'aria-selected') === 'true');
    ok('B9 news row shows the pinned cards', await vis(p, '#latest') && await p.locator('#latest .ncard, #latest a').count() >= 2);
    const m = p.locator('#latest [data-open="method"]').first();
    await m.scrollIntoViewIfNeeded(); await m.click();
    await p.waitForTimeout(400);
    ok('B10 How we count card opens the method popup', await vis(p, '#modal-method'));
    await p.keyboard.press('Escape');
    await p.locator('#ai-demo').scrollIntoViewIfNeeded();
    await p.waitForTimeout(2500);
    ok('B11 language chat shows a question', ((await p.textContent('#ai-demo [data-bind="chatQ"]')) || '').trim().length > 5);
    await p.click('footer [data-open="privacy"]');
    await p.waitForTimeout(300);
    ok('B12 footer Privacy opens', await vis(p, '#modal-privacy'));
    await p.keyboard.press('Escape');
    ok('B13 no page errors (detailed, desktop)', p.errs.length === 0, p.errs.join(' | '));
    await p.context().close();
  }

  // ---------- C. Phone
  {
    const p = await page(390, 844);
    await p.goto(BASE, { waitUntil: 'load' });
    await p.waitForTimeout(500);
    ok('C1 phone: short version first', await p.evaluate(() => document.documentElement.dataset.view) === 'short');
    ok('C2 phone: no sideways scroll', await noOverflow(p));
    await p.click('.menu-btn');
    await p.waitForTimeout(300);
    ok('C3 phone: menu opens', await vis(p, '#mnav'));
    await p.click('.menu-btn');
    await p.waitForTimeout(300);
    ok('C4 phone: menu closes', !(await vis(p, '#mnav')));
    const ph = await p.evaluate(() => { const r = document.querySelector('.ph').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
    ok('C5 phone: the phone picture fits the screen', ph);
    ok('C5b phone: the small "link in the middle" picture is used', await p.locator('.hub__svg--m').isVisible() && !(await p.locator('.hub__svg--d').isVisible()));
    const d = p.locator('.talk [data-buy="demo"]');
    await d.scrollIntoViewIfNeeded(); await d.click();
    await p.waitForTimeout(400);
    const fits = await p.evaluate(() => { const r = document.querySelector('#modal-buy .modal__card').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; });
    ok('C6 phone: demo popup opens and fits', await vis(p, '#modal-buy') && fits);
    await p.keyboard.press('Escape');
    ok('C7 phone: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await p.context().close();
  }

  // ---------- D. Reduced motion
  {
    const p = await page(1440, 900, { reduce: true });
    await p.goto(BASE, { waitUntil: 'load' });
    await p.locator('[data-gain]').scrollIntoViewIfNeeded();
    await p.waitForTimeout(400);
    const bars = await p.evaluate(() => [...document.querySelectorAll('.gain__bar')].every(b => b.getBoundingClientRect().height > 5));
    const risen = await p.evaluate(() => document.querySelectorAll('.rise').length === 0);
    ok('D1 reduced motion: phone shows an answer, charts are full, nothing waits to rise', await p.locator('.ph__chat .ph__tag').count() === 1 && bars && risen);
    await p.context().close();
  }

  // ---------- S. Guest surveys page: the builder (settings left, phone right), the steps map, the dashboard
  {
    const p = await page(1440, 900);
    const SV = new URL('surveys', BASE).href;
    const B = '#builder';
    await p.goto(SV, { waitUntil: 'load' });
    await p.waitForTimeout(400);
    ok('S1 start screen with buttons, the panel, the steps map and the dashboard', await vis(p, `${B} .sv__go`) && await vis(p, `${B} .sv__new-menu`) && await p.locator(`${B} .sv__pill`).count() === 2 && await vis(p, '[data-sv-settings] .svp__o') && await p.locator('[data-sv-flow] .svflow__n').count() === 8 && await vis(p, '[data-svdash] .db__kpi'));
    ok('S1b no emoji anywhere on the page', await p.evaluate(() => !/(?![\u2190-\u21FF])\p{Extended_Pictographic}/u.test(document.body.innerText)));
    ok('S1c header has a way back to the home page', await vis(p, '.notes__home') && await p.getAttribute('.notes__home', 'href') === './');
    ok('S1d grey-blue is the main colour by default', /afc4d6/i.test(await p.evaluate(() => document.querySelector('#builder [data-survey]').style.getPropertyValue('--sv-acc'))));
    ok('S1e dashboard shows a busy week (100+ answers)', +(await p.textContent('.db__kpi:nth-child(3) .db__v')) >= 100);
    await p.click(`${B} [data-act="next"]`); await p.waitForTimeout(350);
    ok('S2 first question is how they found you', (await p.textContent(`${B} .sv__q`)) === QS.found && (await p.textContent('[data-sv-gain]')).includes(COPY.gain.found[0]));
    const gap = await p.evaluate(() => { const s = document.querySelector('#builder .svphone__screen').getBoundingClientRect(), b = document.querySelector('#builder .sv__back').getBoundingClientRect(); return [Math.round(s.bottom - b.bottom), Math.round(b.left - s.left)]; });
    ok('S2b the back button sits clear of the phone\'s rounded corner', gap[0] >= 12 && gap[1] >= 12, gap.join(' '));
    await p.click(`${B} [data-choose="${FOUND[0]}"]`); await p.waitForTimeout(400);
    await p.click(`${B} [data-act="back"]`); await p.waitForTimeout(350);
    ok('S3 Back returns to the previous question', (await p.textContent(`${B} .sv__q`)) === QS.found);
    await p.goto(SV, { waitUntil: 'load' });
    const ans0 = await p.textContent('.db__kpi:nth-child(3) .db__v');
    const own = await survey(p, B, [['next'], ['choose', FOUND[1]], ['pick', ['Best flat white in Hackney']], ['rate', 5], ['pick', ['The coffee', 'Friendly team']], ['text', 'Lovely place.'], ['choose', 'Kemi'], ['nps', 10]]);
    ok('S4 happy path: owner sees AI source, rating, team, NPS and words for the site', own.includes(COPY['owner.labels'].throughAI) && /5 of 5/.test(own) && /Kemi/.test(own) && /likely to recommend/.test(own) && /flat white/.test(own), own.slice(0, 200));
    ok('S5 end screen: 3 links (no review unless added), the discount and Did you know', await p.locator(`${B} .sv__link`).count() === 3 && !(await p.locator(`${B} .sv__fair`).count()) && await vis(p, `${B} .sv__coupon`) && await vis(p, `${B} .sv__dyk`));
    const ans1 = await p.textContent('.db__kpi:nth-child(3) .db__v');
    ok('S6 the answer lands in the dashboard live', +ans1 === +ans0 + 1 && /your answer/.test(await p.textContent('.db__kpi:nth-child(3)')), `${ans0} → ${ans1}`);
    await p.click('.svp__more summary');
    await p.click('[data-set="shape"][data-v="square"]'); await p.click('[data-set="bg"][data-v="dark"]'); await p.click('[data-set="color"] >> nth=2');
    await p.click('[data-set="links"][data-v="x"]'); await p.click('[data-set="ends"][data-v="discount"]');
    const st = await p.evaluate(() => { const r = document.querySelector('#builder [data-survey]'); return [r.dataset.shape, r.dataset.bg, r.style.getPropertyValue('--sv-acc')]; });
    ok('S7 panel changes buttons, background and colour', st[0] === 'square' && st[1] === 'dark' && /#/.test(st[2]), st.join(' '));
    await p.click('[data-set="links"][data-v="review"]'); await p.click('[data-set="links"][data-v="tripadvisor"]');
    ok('S8 panel adds X and both review links, removes the discount; the fair-use line shows', await p.locator(`${B} .sv__link`).count() === 6 && !(await p.locator(`${B} .sv__coupon`).count()) && await vis(p, `${B} .sv__fair`));
    await p.click(`${B} [data-act="again"]`); await p.waitForTimeout(400);
    const own2 = await survey(p, B, [['next'], ['choose', FOUND[3]], ['rate', 1], ['pick', ['Long wait']], ['text', 'Waited 20 minutes.'], ['choose', YES], ['fill', 'test@example.com'], ['next'], ['nps', 2]]);
    ok('S9 unhappy path: alert, quote and a call-back with the contact', own2.includes(COPY['owner.labels'].alert) && /Long wait/.test(own2) && /test@example\.com/.test(own2) && /unlikely to recommend/.test(own2), own2.slice(0, 200));
    await p.click('[data-set="startBtns"][data-v="hours"]'); await p.click('[data-set="startBtns"][data-v="menu"]'); await p.waitForTimeout(300);
    ok('S10 start screen: opening hours and the new-menu card can be switched off', await p.locator(`${B} .sv__pill`).count() === 1 && !(await p.locator(`${B} .sv__new-menu`).count()));
    await p.click('[data-set="staff"]'); await p.click('[data-set="nps"]'); await p.waitForTimeout(300);
    ok('S11 team and NPS questions can be switched off', await p.locator('[data-sv-flow] .svflow__n.is-off').count() === 2);
    await p.click(`${B} [data-act="next"]`); await p.waitForTimeout(350);
    await p.click(`${B} [data-choose="${FOUND[0]}"]`); await p.waitForTimeout(350);
    await p.click(`${B} [data-rate="3"]`); await p.waitForTimeout(400);
    ok('S12 a 3 asks what wasn’t right', (await p.textContent(`${B} .sv__q`)) === QS.better);
    await p.click('[data-set="key"][data-v="hotel"]'); await p.waitForTimeout(400);
    ok('S13 switching to a hotel changes the survey and the dashboard', /Quiet Mews/.test(await p.textContent(`${B} .sv__brand`)) && /Quiet Mews/.test(await p.textContent('[data-svdash]')));
    await p.click('[data-period="month"]'); await p.waitForTimeout(300);
    ok('S14 dashboard switches to the last 30 days', +(await p.textContent('.db__kpi:nth-child(3) .db__v')) >= COPY['dash.data'].month.answers);
    ok('S15 no page errors (surveys page)', p.errs.length === 0, p.errs.join(' | '));
    await p.context().close();
  }

  // ---------- E. Other pages
  {
    const p = await page(1280, 800);
    for (const path of ['news', 'surveys', 'staff-surveys']) {
      p.errs = [];
      await p.goto(new URL(path, BASE).href, { waitUntil: 'load' });
      await p.waitForTimeout(500);
      ok(`E1 /${path} opens with a heading and no errors`, await vis(p, 'h1') && p.errs.length === 0, p.errs.join(' | '));
    }
    await p.goto(new URL('notes', BASE).href, { waitUntil: 'load' });
    await p.waitForTimeout(800);
    ok('E2 old notes address goes to news', /\/start\/news/.test(p.url()), p.url());
    await p.context().close();
  }

  // ---------- E3. News with sample items (fixtures/news_items.json served by host.mjs, ?api=1)
  {
    for (const w of [1280, 390]) {
      const p = await page(w, 900), errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(new URL('news?api=1', BASE).href, { waitUntil: 'load' });
      await p.waitForTimeout(800);
      const st = await p.evaluate(() => ({ big: document.querySelectorAll('.notes__list > .nc--big').length, grid: document.querySelectorAll('.nc-grid .nc').length,
        meta: document.querySelector('.nc--big .nc__meta')?.textContent || '', unpub: /must not show/.test(document.body.innerText), wide: document.documentElement.scrollWidth > innerWidth }));
      ok(`E3 ${w}: newest news big, 9 more in a grid, category · date · reading time, unpublished hidden`, st.big === 1 && st.grid === 9 && /^Updates · 4 Dec 2026 · \d+ min read$/.test(st.meta) && !st.unpub && !st.wide, JSON.stringify(st));
      await p.click('.nc-more'); await p.waitForTimeout(200);
      ok(`E3b ${w}: "Show more" adds the rest`, await p.locator('.nc-grid .nc').count() === 11 && !(await p.locator('.nc-more').count()));
      await p.click('.nc-chip:has-text("Cases")'); await p.waitForTimeout(200);
      ok(`E3c ${w}: the Cases filter leaves only cases`, (await p.locator('.nc__meta').allTextContents()).every(t => t.startsWith('Cases')) && await p.locator('.nc').count() === 3);
      await p.goto(new URL('news?api=1&id=2', BASE).href, { waitUntil: 'load' });
      await p.waitForTimeout(800);
      ok(`E3d ${w}: one news item: meta, title, picture, text, 3 more news, no errors`, /^Cases · 1 Dec 2026/.test(await p.textContent('.article__meta')) && await vis(p, 'h1.article__title') && await vis(p, '.article__img') && await p.locator('.article__more .nc').count() === 3 && await p.locator('.notes__list').isHidden() && errs.length === 0, errs.join(' | '));
      await p.context().close();
    }
  }

  // ---------- F. No sideways scroll at common widths, both versions and the surveys page
  {
    const bad = [];
    for (const w of [320, 768, 1024, 1440]) for (const v of ['?view=short', '?view=full', 'surveys']) {
      const p = await page(w, 900);
      await p.goto(v === 'surveys' ? new URL('surveys', BASE).href : BASE + v, { waitUntil: 'load' });
      await p.waitForTimeout(400);
      if (!(await noOverflow(p))) bad.push(`${w}/${v}`);
      if (p.errs.length) bad.push(`${w}/${v} errors: ${p.errs.join(' | ')}`);
      await p.context().close();
    }
    ok('F1 no sideways scroll or errors at 320/768/1024/1440 (short, detailed, surveys)', bad.length === 0, bad.join(', '));
  }
} catch (e) {
  ok('runner', false, e.message.split('\n')[0]);
}
const fails = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
console.log(`\n${ENGINE}: ${results.length - fails.length} passed, ${fails.length} failed`);
await b.close();
process.exit(0);
