# r29_design.py <projectDir> : design system pass (see the CSS comment). Figtree replaces Instrument Sans,
# one CSS block "/* r29: design system */" is appended last to css/style.css. No HTML or JS changes.
# Fonts: Figtree, SIL Open Font License 1.1 (Google Fonts), latin + latin-ext woff2, written to fonts/.
import base64, os, sys
d = sys.argv[1]
css_path = os.path.join(d, 'css', 'style.css')
s = open(css_path, encoding='utf-8').read()
assert '/* r29: design system' not in s, 'r29 already applied'

# 1. fonts: write Figtree files (the Instrument Sans files stay on disk, unused)
FONTS = @@FONTS@@
for name, b64 in FONTS.items():
    with open(os.path.join(d, 'fonts', name), 'wb') as f: f.write(base64.b64decode(b64))

# 2. @font-face: the two Instrument Sans faces become Figtree (same unicode ranges)
for sub in ['latin-ext', 'latin']:
    old = "  font-family: 'Instrument Sans';\n  font-style: normal;\n  font-weight: 400 700;\n  font-stretch: 100%;\n  font-display: swap;\n  src: url('../fonts/instrument-sans-@SUB@.woff2') format('woff2');".replace('@SUB@', sub)
    new = "  font-family: 'Figtree';\n  font-style: normal;\n  font-weight: 300 800;\n  font-display: swap;\n  src: url('../fonts/figtree-@SUB@.woff2') format('woff2');".replace('@SUB@', sub)
    assert s.count(old) == 1, 'font-face ' + sub
    s = s.replace(old, new)

# 3. the design block, last in the file
CSS = @@CSS@@
s = s.rstrip('\n') + '\n\n' + CSS
open(css_path, 'w', encoding='utf-8').write(s)
print('r29 applied to', d)
