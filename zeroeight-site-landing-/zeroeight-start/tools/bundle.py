# bundle.py <src_dir> <out_dir>: one-file pages for zeroeight.app/start/ (CSS, JS and fonts inlined)
import sys, base64, re, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
css = open(f'{src}/css/style.css').read()
css = re.sub(r"url\('\.\./fonts/([^']+)'\)", lambda m: "url('data:font/woff2;base64," + base64.b64encode(open(f'{src}/fonts/{m.group(1)}', 'rb').read()).decode() + "')", css)
js = open(f'{src}/js/main.js').read()
assert '</script' not in js and '</style' not in css
for page in ['index.html', 'news.html', 'notes.html', 'surveys.html', 'staff-surveys.html']:  # notes.html = redirect to /start/news
    s = open(f'{src}/{page}').read()
    s = re.sub(r'<link rel="preload"[^>]*>\n', '', s)
    s = s.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '</style>')
    if '<script src="js/main.js" defer></script>' in s:
        s = s.replace('<script src="js/main.js" defer></script>\n', '')
        s = s.replace('</body>', '<script>\n' + js + '</script>\n</body>')
    open(f'{out}/{page}', 'w').write(s)
print('bundled', out)
