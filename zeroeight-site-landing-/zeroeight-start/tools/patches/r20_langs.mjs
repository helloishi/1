// r20_langs.mjs <projectDir> <qaDir>: the languages chat goes to 12 languages, each with a visitor and their city;
// the assistants table keeps its six language columns and gains the researched assistants.
import fs from 'node:fs';
const [d, q] = process.argv.slice(2);
const rep = (s, a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(c + ' × ' + a.slice(0, 80)); return s.split(a).join(b); };

let j = fs.readFileSync(`${d}/js/main.js`, 'utf8');
// ---- 12 languages, a city for each visitor
j = rep(j, `// We ask ChatGPT and Claude, each in six languages; NAMED[model][language] = the business is named
const C_MODELS = [['ChatGPT', 'Global'], ['Claude', 'Global']];
const C_LANG_NAMES = ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'];
const C_NAMED = [[1, 1, 0, 1, 0, 0], [1, 0, 1, 0, 0, 0]];
const C_LANGS = ['EN', 'FR', 'DE', 'ES', 'ZH', 'AR'];`,
`// We ask ChatGPT and Claude in the languages locals and visitors use; NAMED[model][language] = the business is named.
// Each language comes with a made-up visitor and the city they ask from (people often ask from home, before the trip).
const C_MODELS = [['ChatGPT', 'Global'], ['Claude', 'Global']];
const C_LANG_NAMES = ['English', 'French', 'German', 'Spanish', 'Italian', 'Portuguese', 'Dutch', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi'];
const C_LANGS = ['EN', 'FR', 'DE', 'ES', 'IT', 'PT', 'NL', 'ZH', 'JA', 'KO', 'AR', 'HI'];
const C_CITY = ['London', 'Paris', 'Berlin', 'Madrid', 'Milan', 'São Paulo', 'Amsterdam', 'Shanghai', 'Tokyo', 'Seoul', 'Riyadh', 'Mumbai'];
const C_NAMED = [[1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0]];
// the assistants table shows app languages for the six biggest visitor languages only
const AI_COLS = ['EN', 'FR', 'DE', 'ES', 'ZH', 'AR'];
const AI_COL_NAMES = ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'];`);
j = rep(j, "const C_ORDER = Array.from({ length: 12 }, (_, k) => [k % 2, (k + Math.floor(k / 6)) % 6]);",
  "const C_ORDER = Array.from({ length: 2 * C_LANGS.length }, (_, k) => [k % 2, (k + Math.floor(k / C_LANGS.length)) % C_LANGS.length]);");
j = rep(j, "      const g = c => [...langs].map((x, i) => x === c ? C_LANG_NAMES[i] : null).filter(Boolean).join(', ');",
  "      const g = c => [...langs].map((x, i) => x === c ? AI_COL_NAMES[i] : null).filter(Boolean).join(', ');");
j = rep(j, "el('span.ais__marks', null, C_LANGS.map(c => el('span.ais__c', c)))", "el('span.ais__marks', null, AI_COLS.map(c => el('span.ais__c', c)))");
j = rep(j, "[el('span.model__dot'), el('span', name), el('span.model__region', C_LANGS[i])]",
  "[el('span.model__dot'), el('span.model__n', null, [name, el('span.model__from', i ? 'tourist from ' + C_CITY[i] : 'local, London')]), el('span.model__region', C_LANGS[i])]");
j = rep(j, "    $('[data-chat=\"region\"]').textContent = C_MODELS[mi][1];",
  "    $('[data-chat=\"region\"]').textContent = this.lang ? 'From ' + C_CITY[this.lang] : 'In London';");

// ---- researched assistants join the table
const res = JSON.parse(fs.readFileSync(`${q}/assistants-research.json`, 'utf8')).filter(a => a.consumer && /^[1p-]{6}$/.test(a.langs));
const rows = res.map(a => `['${a.name.replace(/'/g, '’')}', '${(a.maker + ' · ' + a.country + (/only/i.test(a.availability) ? ' only' : '')).replace(/'/g, '’')}', '${a.langs}']`);
j = rep(j, "['Qwen', 'Alibaba · China', '111111'], ['Doubao', 'ByteDance · China only', '----1-'], ['Yuanbao', 'Tencent · China only', 'p---1-']\n];",
  "['Qwen', 'Alibaba · China', '111111'], ['Doubao', 'ByteDance · China only', '----1-'], ['Yuanbao', 'Tencent · China only', 'p---1-']" + (rows.length ? ',\n  ' + rows.join(', ') : '') + "\n];");
j = rep(j, '// Research of 5 Nov 2026; every figure is from the source given with its country.', '// Research of 5 Nov 2026 (more assistants added 21 Nov 2026); every figure is from the source given with its country.');

// ---- every chat question in all 12 languages
const tr = JSON.parse(fs.readFileSync(`${q}/chat-translations.json`, 'utf8'));
const i0 = j.indexOf('/*@CHAT*/const CHAT = '), i1 = j.indexOf('/*@END*/', i0);
const CHAT = (0, eval)('(' + j.slice(i0 + '/*@CHAT*/const CHAT = '.length, i1).replace(/;\s*$/, '') + ')');
let n = 0;
for (const [type, arr] of Object.entries(CHAT)) arr.forEach((sc, k) => {
  const t = tr.find(x => x.type === type && x.n === k);
  if (!t || t.en !== sc.langs[0]) throw new Error('no translation for ' + type + ' ' + k);
  const [en, fr, de, es, zh, ar] = sc.langs;
  sc.langs = [en, fr, de, es, t.it, t.pt, t.nl, zh, t.ja, t.ko, ar, t.hi];
  n++;
});
const body = '{\n' + Object.entries(CHAT).map(([type, arr]) => `  ${type}: [\n` + arr.map(sc => '    ' + JSON.stringify(sc)).join(',\n') + '\n  ]').join(',\n') + '\n};';
j = j.slice(0, i0) + '/*@CHAT*/const CHAT = ' + body + j.slice(i1);
fs.writeFileSync(`${d}/js/main.js`, j);

// ---- page copy and styles
let h = fs.readFileSync(`${d}/index.html`, 'utf8');
h = rep(h, "<span class=\"chat__legend\">● names you  ○ doesn't. We ask in the languages locals and visitors use.</span>",
  "<span class=\"chat__legend\">● names you  ○ doesn't. People ask mostly in their own language – and often from home, before the trip. Both change the answer.</span>");
h = rep(h, 'From each maker\'s help pages and app store listings, checked 5 Nov 2026.', 'From each maker\'s help pages and app store listings, checked 5 and 21 Nov 2026.');
fs.writeFileSync(`${d}/index.html`, h);

let c = fs.readFileSync(`${d}/css/style.css`, 'utf8');
c = rep(c, '/* Examples block, second half: what AI says and what you do about it */',
  `/* Languages list: each language with its visitor and city */
.model__n { display: flex; flex-direction: column; gap: 1px; min-width: 0; text-align: left; }
.model__from { font-size: 12px; font-weight: 400; opacity: .65; }
.langs { flex-wrap: wrap; }

/* Examples block, second half: what AI says and what you do about it */`);
fs.writeFileSync(`${d}/css/style.css`, c);
console.log('langs ok:', n, 'questions ×', C_LANG_NAMES_COUNT(), 'languages;', rows.length, 'assistants added');
function C_LANG_NAMES_COUNT() { return 12; }
