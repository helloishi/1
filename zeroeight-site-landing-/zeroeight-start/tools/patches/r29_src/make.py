# make.py : writes ../r29_design.py with the CSS block and the Figtree fonts embedded (run after editing r29_design.css)
import base64, os
here = os.path.dirname(os.path.abspath(__file__))
css = open(f'{here}/r29_design.css').read()
fonts = {n: base64.b64encode(open(f'{here}/{n}', 'rb').read()).decode() for n in ['figtree-latin.woff2', 'figtree-latin-ext.woff2']}
tpl = open(f'{here}/template.py').read()
out = tpl.replace('@@CSS@@', repr(css)).replace('@@FONTS@@', repr(fonts))
open(f'{here}/../r29_design.py', 'w').write(out)
print('wrote r29_design.py', len(out))
