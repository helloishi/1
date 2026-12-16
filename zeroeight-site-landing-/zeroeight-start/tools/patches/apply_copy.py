# apply_copy.py <projectDir> <new-copy.json>: put a new set of copy on the surveys page, the survey engine and the home block.
# The engine's SV_COPY block is swapped whole; HTML strings are replaced only inside their own section, with counts checked.
import sys, os, json, re, html
d, newf = sys.argv[1], sys.argv[2]
q = os.path.expanduser('~/dev/zeroeight-qa')
OLD = json.load(open(f'{q}/copy/active.json'))
NEW = json.load(open(newf))
assert set(OLD) == set(NEW), set(OLD) ^ set(NEW)
H = lambda t: t.replace('&', '&amp;')  # the HTML writes & as &amp;

def swap_block(s):
    i = s.index('/*@COPY*/') + len('/*@COPY*/'); k = s.index('/*@ENDCOPY*/', i)
    return s[:i] + json.dumps(NEW, ensure_ascii=False, separators=(',', ':')) + s[k:]
for f in [f'{d}/js/main.js', f'{q}/patches/r21_survey.js']:
    s = open(f).read(); open(f, 'w').write(swap_block(s))

def scoped(s, start, end, pairs):
    i = s.index(start); k = s.index(end, i)
    part = s[i:k]
    for a, b in pairs:
        if a == b: continue
        assert part.count(a) >= 1, ('missing', a[:60], start[:40])
        part = part.replace(a, b)
    return s[:i] + part + s[k:]

sp = open(f'{d}/surveys.html').read()
sp = sp.replace(H(OLD['page.metaDescription']), H(NEW['page.metaDescription']))
hero = [(f'svhero__k">{OLD["hero.kicker"]}<', f'svhero__k">{NEW["hero.kicker"]}<'),
        (f'id="sv-title">{H(OLD["hero.title"])}<', f'id="sv-title">{H(NEW["hero.title"])}<'),
        (f'svhero__lead">{H(OLD["hero.lead"])}<', f'svhero__lead">{H(NEW["hero.lead"])}<'),
        (f'<span>{OLD["hero.cta1"]}</span>', f'<span>{NEW["hero.cta1"]}</span>'),
        (f'<span>{OLD["hero.cta2"]}</span>', f'<span>{NEW["hero.cta2"]}</span>'),
        (f'qcard__q">{OLD["survey.questions"]["found"]}<', f'qcard__q">{NEW["survey.questions"]["found"]}<'),
        (f'qcard__q">{OLD["survey.questions"]["rate"]}<', f'qcard__q">{NEW["survey.questions"]["rate"]}<'),
        (f'qcard__q">{OLD["survey.questions"]["liked"]}<', f'qcard__q">{NEW["survey.questions"]["liked"]}<')]
for i in (0, 1, 2):
    hero.append((f'qcard__opt{" is-on" if i == 1 else ""}">{OLD["survey.found"][i]}<', f'qcard__opt{" is-on" if i == 1 else ""}">{NEW["survey.found"][i]}<'))
sp = scoped(sp, '<section class="svhero"', '<ol class="svsteps">', hero)
steps = []
for (ot, op), (nt, np_) in zip(OLD['steps'], NEW['steps']):
    steps += [(f'<b>{ot}</b><p>{op}</p>', f'<b>{nt}</b><p>{np_}</p>')]
sp = scoped(sp, '<ol class="svsteps">', '</ol>', steps)
sp = scoped(sp, '<section class="builder"', '<div class="svp"', [(f'id="b-title">{OLD["builder.title"]}<', f'id="b-title">{NEW["builder.title"]}<'), (f'svsec__p">{OLD["builder.sub"]}<', f'svsec__p">{NEW["builder.sub"]}<')])
sp = scoped(sp, '<section class="sol__cta"', '</section>', [(f'id="sol-cta">{OLD["cta.title"]}<', f'id="sol-cta">{NEW["cta.title"]}<'), (f'<p class="sol__p">{OLD["cta.text"]}</p>', f'<p class="sol__p">{NEW["cta.text"]}</p>')])
open(f'{d}/surveys.html', 'w').write(sp)

h = open(f'{d}/index.html').read()
home = [(f'<h3 class="qv__h">{OLD["home.title"]}</h3>', f'<h3 class="qv__h">{NEW["home.title"]}</h3>'),
        (f'<p class="qv__bs">{OLD["home.text"]}</p>', f'<p class="qv__bs">{NEW["home.text"]}</p>'),
        (f'<span>{OLD["home.button"]}</span>', f'<span>{NEW["home.button"]}</span>')]
# home.bullets = three example numbers [value, label] in the survey block (since 7.3.0)
home += [(f'<li><b>{a[0]}</b><span>{a[1]}</span></li>', f'<li><b>{b[0]}</b><span>{b[1]}</span></li>') for a, b in zip(OLD['home.bullets'], NEW['home.bullets'])]
h = scoped(h, '<div class="svhome"', '<!-- 4 · let', home)
open(f'{d}/index.html', 'w').write(h)

json.dump(NEW, open(f'{q}/copy/active.json', 'w'), ensure_ascii=False, indent=1)
print('copy applied')
