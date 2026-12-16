# r19_page.py <projectDir> <qaDir>: the case-driven survey engine + dashboard, the surveys page layout, CSS, cases JSON
import sys, json
d, q = sys.argv[1], sys.argv[2]

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, (c, a[:90])
    return s.replace(a, b)

def cut(s, start, end, new):
    assert s.count(start) == 1, start[:70]
    i = s.index(start); k = s.index(end, i) + len(end)
    return s[:i] + new + s[k:]

cases = json.load(open(f'{q}/cases.json'))
assert [c['key'] for c in cases] == ['cafe', 'restaurant', 'hotel', 'salon']
js_cases = json.dumps(cases, ensure_ascii=False, separators=(',', ':'))
assert '</script' not in js_cases

j = open(f'{d}/js/main.js').read()
eng = open(f'{q}/patches/r19_survey.js').read().replace('/*@CASES*/[]/*@END*/', '/*@CASES*/' + js_cases + '/*@END*/')
j = cut(j, '/* ==========================================================================\n   Guest survey demo: a made-up coffee shop survey',
        "const Surveys = { init() { $$('[data-svdemo]').forEach(makeSurvey); } };\n", eng)
open(f'{d}/js/main.js', 'w').write(j)

h = open(f'{d}/index.html').read()
h = rep(h, '<div class="gal gal--survey" data-svdemo>', '<div class="gal gal--survey" data-svdemo data-sv-case="cafe">')
open(f'{d}/index.html', 'w').write(h)

sp = open(f'{d}/surveys.html').read()
WHY = sp[sp.index('<ul class="sv-why">'):sp.index('</ul>', sp.index('<ul class="sv-why">')) + 5]
NEW = f'''    <section class="sol__block svdemo" data-svdemo data-sv-case="cafe" aria-labelledby="sol-try">
      <div class="svdemo__intro">
        <h2 class="sol__h" id="sol-try">Try it yourself</h2>
        <p class="sol__p">Pick a business and tap through like a guest would. Change the look on the left – then see what the owner gets.</p>
        {WHY}
      </div>
      <div class="svp" data-sv-settings></div>
      <div class="sv" data-survey aria-label="Example guest survey"></div>
      <div class="sv-owner" data-sv-owner aria-live="polite"></div>
    </section>

    <section class="sol__block dash" data-svdash data-sv-case="cafe" aria-label="Example owner dashboard"></section>
'''
sp = cut(sp, '    <section class="sol__block svdemo" data-svdemo aria-labelledby="sol-try">', '    </section>\n', NEW)
open(f'{d}/surveys.html', 'w').write(sp)

c = open(f'{d}/css/style.css').read()
c = rep(c, '/* Examples block, second half: what AI says and what you do about it */', open(f'{q}/patches/r19.css').read() + '\n/* Examples block, second half: what AI says and what you do about it */')
open(f'{d}/css/style.css', 'w').write(c)
print('page ok')
