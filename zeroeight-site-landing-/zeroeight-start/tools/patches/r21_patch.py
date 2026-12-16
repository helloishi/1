# r21_patch.py <projectDir> <qaDir>: the strict survey builder page, new engine, plain dashboard, survey on the home page
import sys, json, re
d, q = sys.argv[1], sys.argv[2]

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, (c, a[:90])
    return s.replace(a, b)

def cut(s, start, end, new, keep_end=False):
    assert s.count(start) == 1, start[:70]
    i = s.index(start); k = s.index(end, i)
    return s[:i] + new + (s[k:] if keep_end else s[k + len(end):])

cases = json.dumps(json.load(open(f'{q}/cases.json')), ensure_ascii=False, separators=(',', ':'))
j = open(f'{d}/js/main.js').read()
eng = open(f'{q}/patches/r21_survey.js').read().replace('/*@CASES*/[]/*@END*/', '/*@CASES*/' + cases + '/*@END*/')
j = cut(j, '/* ==========================================================================\n   Guest survey demo (pilot slide 3 and the Guest surveys page).',
        "const Surveys = { init() { $$('[data-svdemo]').forEach(makeSurvey); $$('[data-svdash]').forEach(makeDashboard); } };\n", eng)
open(f'{d}/js/main.js', 'w').write(j)

c = open(f'{d}/css/style.css').read()
c = cut(c, '/* Survey looks set from the panel: shape and background', '/* Languages list: each language with its visitor and city */', open(f'{q}/patches/r21.css').read() + '\n', keep_end=True)
c = rep(c, '.sv-why__i { flex: none; width: 22px; text-align: center; }', '.sv-why__i { flex: none; width: 10px; height: 1.5px; margin-top: .72em; background: var(--ink); }')
open(f'{d}/css/style.css', 'w').write(c)

sp = open(f'{d}/surveys.html').read()
sp = cut(sp, '  <main>', '  </main>\n', open(f'{q}/patches/r21_main.html').read())
sp = rep(sp, '<meta name="description" content="A few quick questions your guests answer on their phone. Hear what went well, and what didn’t, while you can still fix it.">',
         '<meta name="description" content="Guest surveys for London businesses: a QR code, a few taps, 30 seconds. See what to fix, who to thank and who found you through AI.">')
open(f'{d}/surveys.html', 'w').write(sp)

h = open(f'{d}/index.html').read()
h = re.sub(r'<span class="sv-why__i">[^<]*</span>', '<span class="sv-why__i"></span>', h)
HOME = '''      <!-- 3b · guest surveys: try one here, build your own on the surveys page -->
      <div class="svhome" data-rise>
        <div class="svhome__text">
          <h3 class="qv__h">Guest surveys</h3>
          <p class="qv__bs">Guests scan a QR code and answer in 30 seconds. Try it on the phone.</p>
          <ul class="svhome__list"><li>Where guests found you – including AI</li><li>What they love and what to fix</li><li>Your rating and NPS, every week</li></ul>
          <a class="btn btn--l btn--filled" href="surveys"><span>Open the survey builder</span><svg class="ico ico--20"><use href="#i-arrow"/></svg></a>
        </div>
        <div data-svdemo data-sv-case="cafe"><div class="svphone"><div class="svphone__screen"><div class="sv sv--phone" data-survey aria-label="Example guest survey"></div></div></div></div>
      </div>

'''
h = rep(h, "      <!-- 4 · let's talk -->", HOME + "      <!-- 4 · let's talk -->")
open(f'{d}/index.html', 'w').write(h)
print('r21 ok')
