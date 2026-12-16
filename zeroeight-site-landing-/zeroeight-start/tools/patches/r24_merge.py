# r24_merge.py <projectDir>: the designer's CSS goes last; three of the designer's engine notes
import sys, os
d = sys.argv[1]
q = os.path.expanduser('~/dev/zeroeight-qa')
c = open(f'{d}/css/style.css').read()
css = open(f'{q}/patches/r22_design.css').read()
assert 'r22 design pass' not in c
c = c.rstrip('\n') + '\n\n' + css.rstrip('\n') + '\n.sv .sv__cta.sv__cta--skip { background: var(--sv-soft); color: var(--sv-ink); }\n'
open(f'{d}/css/style.css', 'w').write(c)

E = [
 # ink on the dark background turns white
 ("    const c = set.color || SV_DEFAULT_COLOUR[set.key] || '#2B2B2B';\n    root.style.setProperty('--sv-acc', c);",
  "    let c = set.color || SV_DEFAULT_COLOUR[set.key] || '#2B2B2B';\n    if (set.bg === 'dark' && c === '#2B2B2B') c = '#FFFFFF'; // ink would vanish on the dark background\n    root.style.setProperty('--sv-acc', c);"),
 # opening hours is information, not a link
 ("      return el('a.sv__pill', { attrs: { href: '#', 'data-act': 'link' } }, [svIcon(icon), el('span', label || (k === 'hours' ? SV_HOURS[set.key] : bookLabel))]);",
  "      const kids = [svIcon(icon), el('span', label || (k === 'hours' ? SV_HOURS[set.key] : bookLabel))];\n      return k === 'hours' ? el('div.sv__pill.sv__pill--info', null, kids) : el('a.sv__pill', { attrs: { href: '#', 'data-act': 'link' } }, kids);"),
 # a quieter Skip
 ("    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }) : null, next ? btn('sv__cta', next, { 'data-act': 'next' }) : null]));",
  "    out.push(el('div.sv__nav', null, [S.path.length > 1 ? btn('sv__back', '← ' + NAV.back, { 'data-act': 'back' }) : null, next ? btn('sv__cta' + (next === NAV.skip ? '.sv__cta--skip' : ''), next, { 'data-act': 'next' }) : null]));"),
 ("    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; $('[data-act=\"next\"]', root).textContent = e.target.value.trim() ? NAV.next : NAV.skip; }",
  "    if (e.target.matches('[data-text]')) { S.ans[id] = e.target.value; svNext(root, e.target.value.trim()); }"),
 ("      $('[data-act=\"next\"]', root).textContent = arr.length ? NAV.next : NAV.skip;\n    } else if (d.choose) {",
  "      svNext(root, arr.length);\n    } else if (d.choose) {"),
 ("const svIcon = (name, html) =>", "// the Next button says Skip (and looks quieter) until something is picked\nconst svNext = (root, picked) => { const b = $('[data-act=\"next\"]', root); if (!b) return; b.textContent = picked ? SV_COPY['survey.nav'].next : SV_COPY['survey.nav'].skip; b.classList.toggle('sv__cta--skip', !picked); };\nconst svIcon = (name, html) =>"),
]
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read()
    for a, b in E:
        assert s.count(a) == 1, (f, a[:70])
        s = s.replace(a, b)
    open(f, 'w').write(s)
print('merge ok')
