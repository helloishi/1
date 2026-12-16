// node fixtures/make.mjs : sample news for the local news page (not real news) and four soft pictures, 800x600 like the admin's "mid"
import { chromium } from 'playwright'; import fs from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 800, height: 600 } });
const pics = [['#E9DFC8', '#C9B48C', '#8E7B5A'], ['#DCE5EC', '#AFC4D6', '#5F7487'], ['#E7E4DD', '#BDB6A6', '#6E675B'], ['#EFE3DA', '#D9B9A6', '#8A6553']];
for (const [i, [a, c, e]] of pics.entries()) {
  await p.setContent(`<body style="margin:0;width:800px;height:600px;background:${a};position:relative;overflow:hidden"><div style="position:absolute;width:520px;height:520px;border-radius:50%;background:${c};left:${120 + i * 60}px;top:${140 - i * 30}px"></div><div style="position:absolute;width:260px;height:260px;border-radius:50%;background:${e};opacity:.55;left:${430 - i * 70}px;top:${250 + i * 20}px"></div></body>`);
  await p.screenshot({ path: `${dir}uploads/n${i + 1}.png` });
}
await b.close();
const body = `<p>This is a sample news item for checking the layout locally. It is not real news. A real item comes from the admin with its own text.</p><h2>What changed</h2><p>${'Short paragraphs read well on a phone, so the text keeps to a few sentences each. '.repeat(6)}</p><ul><li>One point in a list</li><li>Another point, a little longer, to see how it wraps on a narrow screen</li></ul><blockquote>A quote from the owner of the place, in their own words.</blockquote><p>${'More sample text to give the item a realistic length and a reading time. '.repeat(14)}</p>`;
const cat = t => ({ title: t });
const img = k => k ? { url: `/uploads/n${k}.png`, mid: { url: `/uploads/n${k}.png` } } : { url: null, mid: { url: null } };
const items = [
  [1, '2026-12-04', 'Updates', 'Guest surveys now send you an alert when a rating drops', 'Sample: when a guest gives 1 or 2 stars, you get a message the same day, with what they said, so you can reply before it becomes a review.', 1],
  [2, '2026-12-01', 'Cases', 'Sample case: a café in Hackney, six weeks after the first fixes', 'Sample: what we checked, what we fixed, and how often ChatGPT and Claude named the café before and after.', 2],
  [3, '2026-11-28', 'World', 'Sample world news: AI answers now show more local places', 'Sample: a short summary of news about AI search, with a link to the source.', 0],
  [4, '2026-11-25', 'Updates', 'Sample update: checks in twelve languages', 'Sample: the monthly check now asks in the languages your visitors use.', 3],
  [5, '2026-11-21', 'World', 'Sample world news with a much longer title, to see how three lines of a long headline wrap inside a card', 'Sample description.', 4],
  [6, '2026-11-18', 'Cases', 'Sample case without a picture', 'Sample: a card without a picture gets a soft block with its category.', 0],
  [7, '2026-11-14', 'Updates', 'Sample update without a description', '', 0],
  [8, '2026-11-10', 'World', 'Sample world news number eight', 'Sample description.', 2],
  [9, '2026-11-06', 'Updates', 'Sample update number nine', 'Sample description.', 0],
  [10, '2026-11-02', 'Cases', 'Sample case number ten', 'Sample description.', 1],
  [11, '2026-10-29', 'World', 'Sample world news number eleven', 'Sample description.', 0],
  [12, '2026-10-24', 'Updates', 'Sample update number twelve (shown after “Show more”)', 'Sample description.', 3],
].map(([id, date, c, title, description, k]) => ({ id, title, description, content: body, date, published: true, created_at: date + 'T10:00:00Z', news_category_id: null, news_category: cat(c), image: img(k) }));
items.push({ id: 99, title: 'Unpublished sample – must not show', description: '', content: '', date: '2026-12-05', published: false, news_category_id: null, image: img(0) });
fs.writeFileSync(`${dir}news_items.json`, JSON.stringify(items, null, 1));
console.log('fixtures ok', items.length);
