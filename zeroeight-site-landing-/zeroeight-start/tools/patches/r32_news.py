# r32_news.py <projectDir>: news that look like news — cards with a picture (or a soft block), category, date and reading time;
# the newest one big, the rest in a grid with "Show more"; category filters once the API names the categories;
# one news item: a calm reading column and "More news"; home cards in the same look; local preview renders sample cards
import sys, re
d = sys.argv[1]

def rep(s, a, b, f=''):
    c = s.count(a)
    assert c == 1, (f, c, a[:100])
    return s.replace(a, b)

# ---------------- JS ----------------
p = f'{d}/js/main.js'
s = open(p).read()

HELPERS = r"""
// News cards: one look on the news page and on the home page.
// Categories: the admin sends only news_category_id for now. NEWS_CATS maps those ids to names once the admin's
// categories are known (or the API sends news_category.title, which wins). No name → no label, no filters.
const NEWS_CATS = {};
const catTitle = n => String((n.news_category && n.news_category.title) || NEWS_CATS[n.news_category_id] || '').trim();
const catKind = t => !t ? 'none' : /case/i.test(t) ? 'case' : /update|product/i.test(t) ? 'update' : 'world';
const NEWS_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const newsDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${+m[3]} ${NEWS_MON[m[2] - 1]} ${m[1]}` : ''; };
const readMin = n => { const w = (String(n.content || '').replace(/<[^>]*>/g, ' ').match(/[A-Za-z0-9’'£%-]+/g) || []).length; return w >= 120 ? Math.max(1, Math.round(w / 220)) + ' min read' : ''; };
const newsImg = n => n.image ? safeUrl((n.image.mid && n.image.mid.url) || n.image.url) : '';
const newsMeta = n => [catTitle(n), newsDay(n.day), readMin(n)].filter(Boolean).join(' · ');
function newsCard(n, big) {
  const img = newsImg(n), cat = catTitle(n);
  return el('a.nc' + (big ? '.nc--big' : ''), { attrs: { href: newsHref(n) } }, [
    el('span.nc__media.nc__media--' + (img ? 'img' : catKind(cat)), null,
      [img ? el('img', { attrs: { src: img, alt: '', loading: big ? 'eager' : 'lazy' } }) : el('span.nc__ph', { text: cat || 'News', attrs: { 'aria-hidden': 'true' } })]),
    el('span.nc__body', null, [
      el('span.nc__meta', newsMeta(n)),
      el(big ? 'span.nc__title.nc__title--big' : 'span.nc__title', n.title.trim()),
      n.description ? el('span.nc__desc', String(n.description).trim()) : null,
      el('span.nc__more', null, [el('span', 'Read'), arrowIcon(16)])
    ])
  ]);
}

// News page: the newest item big, the rest in a grid (9 at a time); filters when two or more categories have names
function renderNewsList(items) {
  const list = $('.notes__list'), bar = $('.notes__filter');
  if (!items.length) { list.replaceChildren(el('p.notes__empty', { text: 'No news yet.', attrs: { role: 'status' } })); return; }
  const cats = [...new Set(items.map(catTitle).filter(Boolean))];
  let pick = '', shown = 10;
  const draw = focusFrom => {
    const rows = items.filter(n => !pick || catTitle(n) === pick), [first, ...rest] = rows;
    const grid = rest.length ? el('div.nc-grid', null, rest.slice(0, shown - 1).map(n => newsCard(n))) : null;
    const more = rows.length > shown ? el('button.btn.btn--m.btn--outline.nc-more', { text: 'Show more', attrs: { type: 'button' } }) : null;
    if (more) more.addEventListener('click', () => { const from = shown - 1; shown += 9; draw(from); });
    list.replaceChildren(...[first && newsCard(first, true), grid, more].filter(Boolean));
    if (focusFrom != null && grid && grid.children[focusFrom]) grid.children[focusFrom].focus();
  };
  if (bar && cats.length > 1) {
    bar.hidden = false;
    bar.replaceChildren(...['', ...cats].map(c => el('button.nc-chip', { text: c || 'All', attrs: { type: 'button', 'aria-pressed': String(!c) } })));
    [...bar.children].forEach((b, i) => b.addEventListener('click', () => {
      pick = i ? cats[i - 1] : ''; shown = 10;
      [...bar.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    }));
  }
  draw();
}
"""

old_start = s.index('// Notes page: the list, or one note with ?id=;')
old_end = s.index('// One flat record per submission')
NOTES = r"""// News page: the list, or one item with ?id=; nothing published → "No news yet."
function renderNotesPage(items) {
  $('.notes__updated').textContent = items.length ? 'Updated: ' + (newsDay(items[0].day) || '') : ' ';
  const id = URLQ.get('id'), one = id && items.find(n => String(n.id) === id);
  if (!one) { renderNewsList(items); return; }
  document.title = one.title.trim() + ' – zeroeight';
  const img = newsImg(one), more = items.filter(n => n !== one).slice(0, 3);
  const art = el('article.article', null, [
    el('a.t-label.article__back', { text: '← All news', attrs: { href: 'news' + keepQ.replace('&', '?') } }),
    el('p.article__meta', newsMeta(one)),
    el('h1.article__title', one.title.trim()),
    one.description ? el('p.article__lead', String(one.description).trim()) : null,
    img ? el('img.article__img', { attrs: { src: img, alt: '' } }) : null,
    el('div.article__body', null, cleanHtml(one.content))
  ]);
  const next = more.length ? el('section.article__more', { attrs: { 'aria-labelledby': 'more-news' } }, [
    el('h2.article__more-h', { text: 'More news', attrs: { id: 'more-news' } }), el('div.nc-grid', null, more.map(n => newsCard(n)))
  ]) : null;
  $$('.notes__updated, .notes__title, .notes__lead, .notes__filter, .notes__list').forEach(x => { x.hidden = true; });
  $('.notes__press').before(...[art, next].filter(Boolean));
}

"""
s = s[:old_start] + NOTES + s[old_end:]
s = rep(s, "const newsLabel = n => [fmtDate(n.day), n.news_category && n.news_category.title].filter(Boolean).join(' | ');\n",
        "const newsLabel = n => [newsDay(n.day), catTitle(n)].filter(Boolean).join(' · ');\n" + HELPERS, p)
# home popup and home cards: the same date style; a news item without a picture gets a soft block with its category
s = rep(s, "el('span.kv__k', fmtDate(n.day) || 'Note')", "el('span.kv__k', newsDay(n.day) || 'News')", p)
s = rep(s, "const noteCard = n => ({ title: n.title.trim(), href: newsHref(n), label: fmtDate(n.day) || 'News', image: n.image });",
        "const noteCard = n => ({ title: n.title.trim(), href: newsHref(n), label: newsDay(n.day) || 'News', image: n.image, cat: catTitle(n) });", p)
s = rep(s, "el('span.ncard__img.ncard__img--none', { text: c.cover || '08', attrs: { 'aria-hidden': 'true' } })",
        "(c.cover ? el('span.ncard__img.ncard__img--none', { text: c.cover, attrs: { 'aria-hidden': 'true' } })\n          : el('span.ncard__img.ncard__img--ph.ncard__img--' + catKind(c.cat), { text: c.cat || 'News', attrs: { 'aria-hidden': 'true' } }))", p)
# local preview: the sample items go through the same renderer
s = rep(s, """    const demo = $('#notes-demo');
    $('.notes__updated').textContent = demo.dataset.updated;
    $('.notes__list').replaceChildren(demo.content.cloneNode(true));
    return done();""", """    renderNotesPage(newsItems(JSON.parse($('#notes-demo').textContent)));
    return done();""", p)
open(p, 'w').write(s)

# ---------------- news.html ----------------
p = f'{d}/news.html'
s = open(p).read()
s = rep(s, "<p class=\"notes__lead\">What we're doing, how we count, and what we find. Newest first.</p>",
        "<p class=\"notes__lead\">What’s new in zeroeight, stories from the places we work with, and news about AI search from around the world.</p>\n    <div class=\"notes__filter\" role=\"group\" aria-label=\"Show news by type\" hidden></div>", p)
DEMO = """<!-- sample cards, shown only in a local preview without the API (main.js); on zeroeight.app the news come from the admin -->
<script type="application/json" id="notes-demo">[
 {"id": 901, "published": true, "date": "2026-12-03", "news_category": {"title": "Updates"}, "title": "Guest surveys now send an alert when a rating drops", "description": "Sample card for the local preview. The text of a real update from the admin goes here."},
 {"id": 902, "published": true, "date": "2026-11-27", "news_category": {"title": "Cases"}, "title": "Sample case: what changed after six weeks of fixes", "description": "Sample card for the local preview."},
 {"id": 903, "published": true, "date": "2026-11-20", "news_category": {"title": "World"}, "title": "Sample news: AI search around the world", "description": "Sample card for the local preview."},
 {"id": 904, "published": true, "date": "2026-11-12", "news_category": {"title": "Updates"}, "title": "Sample update: checks in more languages", "description": "Sample card for the local preview."}
]</script>"""
s, n = re.subn(r'<!-- design placeholders.*?</template>', lambda m: DEMO, s, flags=re.S)
assert n == 1, n
open(p, 'w').write(s)

# ---------------- CSS ----------------
CSS = """
/* r32: news — cards with a picture or a soft block, category · date · reading time; the newest one big; a calm reading column */
.notes__lead { max-width: 34em; font-weight: 400; color: rgba(13, 13, 13, .72); }
.notes__filter { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 32px; }
.notes__filter[hidden] { display: none; }
.nc-chip { min-height: 36px; padding: 0 16px; border: 0; border-radius: 999px; background: var(--soft); color: var(--ink); font: 500 14px var(--font-ui); cursor: pointer; transition: background-color var(--t-fast) var(--ease-calm), color var(--t-fast) var(--ease-calm); }
.nc-chip:hover { background: var(--soft-2); }
.nc-chip[aria-pressed="true"] { background: var(--ink); color: var(--white); }
.nc-chip:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.notes__list { display: flex; flex-direction: column; gap: 56px; margin-top: 48px; border-top: 0; }
.notes__empty { border-bottom: 0; }

.nc { display: flex; flex-direction: column; gap: 16px; min-width: 0; color: var(--ink); text-decoration: none; border-radius: 20px; }
.nc__media { position: relative; display: block; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 20px; background: #F4ECD9; }
.nc__media img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 400ms var(--ease-calm); }
.nc__media--case { background: #E3E9EE; }
.nc__media--world { background: #ECE9E2; }
.nc__ph { position: absolute; left: 20px; bottom: 16px; font-size: 15px; font-weight: 500; color: rgba(13, 13, 13, .58); }
.nc__body { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.nc__meta { font-size: 13.5px; font-weight: 500; color: rgba(13, 13, 13, .58); }
.nc__meta:empty { display: none; }
.nc__title { display: -webkit-box; overflow: hidden; font-size: 21px; line-height: 1.22; font-weight: 500; letter-spacing: -.01em; text-wrap: balance; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.nc__desc { display: -webkit-box; overflow: hidden; font-size: 15.5px; line-height: 1.45; color: rgba(13, 13, 13, .7); -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.nc__more { display: inline-flex; align-items: center; gap: 6px; margin-top: 4px; font-size: 14px; font-weight: 500; }
.nc__more .ico { transition: transform var(--t-fast) var(--ease-calm); }
.nc:focus-visible { outline: 2px solid var(--ink); outline-offset: 6px; }
@media (hover: hover) {
  .nc:hover .nc__media img { transform: scale(1.02); }
  .nc:hover .nc__title { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
  .nc:hover .nc__more .ico { transform: translateX(2px); }
}
.nc--big { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 48px; align-items: center; }
.nc--big .nc__body { gap: 12px; }
.nc__title--big { font-size: clamp(28px, 1.4vw + 16px, 40px); line-height: 1.08; letter-spacing: -.025em; -webkit-line-clamp: 4; }
.nc--big .nc__desc { font-size: 17px; -webkit-line-clamp: 4; }
.nc--big .nc__ph { left: 28px; bottom: 24px; font-size: 17px; }
.nc-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 48px 24px; }
.nc-more { align-self: center; }
@media (max-width: 1023.98px) { .nc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .nc--big { grid-template-columns: minmax(0, 1fr); gap: 20px; } }
@media (max-width: 599.98px) { .nc-grid { grid-template-columns: minmax(0, 1fr); gap: 40px; } .nc__title { font-size: 19px; } .notes__list { gap: 40px; margin-top: 32px; } }

.article { max-width: 720px; margin: 40px auto 0; }
.article__meta { margin-top: 32px; font-size: 14px; font-weight: 500; color: rgba(13, 13, 13, .58); }
.article__meta:empty { display: none; }
.article__title { margin-top: 12px; font-size: clamp(32px, 2.4vw + 18px, 52px); line-height: 1.04; letter-spacing: -.03em; }
.article__lead { margin-top: 20px; font-size: 20px; line-height: 1.45; font-weight: 400; color: rgba(13, 13, 13, .72); }
.article__img { margin-top: 32px; border-radius: 20px; }
.article__body { margin-top: 32px; font-size: 18px; line-height: 1.65; }
.article__body > * + * { margin-top: 1em; }
.article__body h2 { margin-top: 1.8em; font-size: 26px; font-weight: 500; letter-spacing: -.015em; }
.article__body h3, .article__body h4 { margin-top: 1.5em; font-size: 21px; font-weight: 500; }
.article__body a { text-decoration-thickness: 1px; text-underline-offset: 3px; }
.article__body img { border-radius: 16px; }
.article__body blockquote { padding: 4px 0 4px 20px; border-left: 3px solid rgba(13, 13, 13, .14); color: rgba(13, 13, 13, .78); }
.article__body ul, .article__body ol { padding-left: 1.3em; }
.article__body hr { height: 1px; margin: 2em 0; border: 0; background: var(--line); }
.article__more { margin-top: 72px; padding-top: 40px; border-top: 1px solid var(--line); }
.article__more-h { margin: 0 0 24px; font-size: 28px; font-weight: 500; letter-spacing: -.02em; }
@media (max-width: 759.98px) { .article { margin-top: 24px; } .article__lead { font-size: 18px; } .article__body { font-size: 17px; } .article__more { margin-top: 48px; } }

/* home: a news item without a picture gets the same soft block as on the news page */
.ncard__img--ph { display: flex; align-items: flex-end; padding: 16px 20px; background: #F4ECD9; color: rgba(13, 13, 13, .58); font-size: 15px; font-weight: 500; letter-spacing: 0; }
.ncard__img--case { background: #E3E9EE; }
.ncard__img--world { background: #ECE9E2; }
"""
c = open(f'{d}/css/style.css').read()
assert '/* r32:' not in c
open(f'{d}/css/style.css', 'w').write(c.rstrip('\n') + '\n' + CSS)
print('r32 ok')

# r32b: the news page gets the arrow icon (the sprite lives on the home page only); lists in a news item get their dots
p = f'{d}/news.html'
s = open(p).read()
s = rep(s, '<div class="notes">', '<svg class="sprite" aria-hidden="true"><symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol></svg>\n<div class="notes">', p)
open(p, 'w').write(s)
c = open(f'{d}/css/style.css').read()
c = c.rstrip('\n') + '\n.article__body ul { list-style: disc; }\n.article__body ol { list-style: decimal; }\n.article__body li + li { margin-top: .35em; }\n'
open(f'{d}/css/style.css', 'w').write(c)
print('r32b ok')

# r32c: on a phone a card without a picture is a lower block (16:9), so the list isn't a column of empty squares
c = open(f'{d}/css/style.css').read()
c = c.rstrip('\n') + '\n@media (max-width: 599.98px) { .nc__media:not(.nc__media--img) { aspect-ratio: 16 / 9; } }\n'
open(f'{d}/css/style.css', 'w').write(c)
print('r32c ok')

# r32d: the big (newest) card without a picture shows just its text, no big empty block
p = f'{d}/js/main.js'
s = open(p).read()
s = rep(s, """  return el('a.nc' + (big ? '.nc--big' : ''), { attrs: { href: newsHref(n) } }, [
    el('span.nc__media.nc__media--' + (img ? 'img' : catKind(cat)), null,""",
"""  return el('a.nc' + (big ? '.nc--big' : '') + (big && !img ? '.nc--text' : ''), { attrs: { href: newsHref(n) } }, [
    big && !img ? null : el('span.nc__media.nc__media--' + (img ? 'img' : catKind(cat)), null,""", p)
open(p, 'w').write(s)
c = open(f'{d}/css/style.css').read()
c = c.rstrip('\n') + '\n.nc--big.nc--text { display: flex; max-width: 820px; }\n'
open(f'{d}/css/style.css', 'w').write(c)
print('r32d ok')
