// node host.mjs <root> <port> : static files like Rails' public folder on zeroeight.app (/x, /x.html, /x/index.html; one trailing slash dropped)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [root, port] = [path.resolve(process.argv[2]), +process.argv[3]];
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // local only: sample news (fixtures/news_items.json) and their pictures (fixtures/uploads/), so the news page can be checked with ?api=1
  const fx = path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures');
  if (p === '/api/v1/news_items.json' && fs.existsSync(path.join(fx, 'news_items.json'))) { res.writeHead(200, { 'content-type': 'application/json' }); return fs.createReadStream(path.join(fx, 'news_items.json')).pipe(res); }
  if (p.startsWith('/uploads/')) { const u = path.join(fx, p); if (u.startsWith(fx) && fs.existsSync(u)) { res.writeHead(200, { 'content-type': 'image/png' }); return fs.createReadStream(u).pipe(res); } }
  if (p.startsWith('/api/')) { res.writeHead(404); return res.end(); }
  const b = p.replace(/\/$/, ''), f = [b, b + '.html', b + '/index.html'].map(c => path.join(root, c)).find(c => c.startsWith(root) && fs.existsSync(c) && fs.statSync(c).isFile());
  if (!f) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
}).listen(port, '127.0.0.1');
