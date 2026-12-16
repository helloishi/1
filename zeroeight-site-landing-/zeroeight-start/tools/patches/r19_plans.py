# r19_plans.py <projectDir>: Done for you £899 back; Big business becomes a wide row under the four plans
import sys
d = sys.argv[1]

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, (c, a[:90])
    return s.replace(a, b)

def cut(s, start, end, new):
    assert s.count(start) == 1, start[:70]
    i = s.index(start); k = s.index(end, i) + len(end)
    return s[:i] + new + s[k:]

ARROW = '<svg class="ico ico--20"><use href="#i-arrow"/></svg>'
h = open(f'{d}/index.html').read()
DFY_BIG = f'''        <article class="plan" data-reveal-card="3">
          <div class="plan__head"><h3 class="plan__name">Done for you</h3></div>
          <div class="plan__price-wrap"><div class="plan__price"><span class="plan__amount">£899</span><span class="plan__per">+ VAT a month</span></div></div>
          <div class="plan__body">
            <p class="plan__text">Everything in Check + Guests, and we make the changes: Google Business Profile, replies to reviews, your fact page, Tripadvisor. A call once a month.</p>
            <span class="plan__flag">Includes £200 a month for Google and Instagram ads</span>
            <p class="plan__small">We set up and run the ads for you. The ad budget is already in the price, so ads run from month one.</p>
            <div class="plan__cta"><button class="btn btn--l btn--filled btn--full" type="button" data-buy="fixes"><span>Choose</span>{ARROW}</button></div>
          </div>
        </article>
        <article class="plan plan--big" data-reveal-card="4">
          <div class="plan__big-l"><h3 class="plan__name">Big business</h3><span class="plan__big-t">Special prices · Let’s talk</span></div>
          <p class="plan__text">Many locations or a bigger brand? We’ll make you a special offer and price.</p>
          <button class="btn btn--l btn--outline" type="button" data-buy="group"><span>Talk to us</span>{ARROW}</button>
        </article>
'''
h = cut(h, '        <article class="plan plan--big" data-reveal-card="3">', '        </article>\n', DFY_BIG)
h = rep(h, 'then £79–£489 a month.', 'then £79–£899 a month.')
open(f'{d}/index.html', 'w').write(h)

j = open(f'{d}/js/main.js').read()
j = rep(j, "  growth: ['Growth', '£489 + VAT a month', 'Choose Growth'],",
        "  growth: ['Growth', '£489 + VAT a month', 'Choose Growth'],\n  fixes: ['Done for you', '£899 + VAT a month', 'Choose Done for you'],")
j = rep(j, '// free_check | pilot | basic | listen | growth | group | demo | notify', '// free_check | pilot | basic | listen | growth | fixes | group | demo | notify')
open(f'{d}/js/main.js', 'w').write(j)

c = open(f'{d}/css/style.css').read()
c = rep(c, '.plan__amount--talk { font-size: clamp(36px, 3.4vw, 48px); letter-spacing: -.03em; }',
        '.plan--big { grid-column: 1 / -1; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px 32px; }\n'
        '.plan__big-l { display: flex; flex-direction: column; gap: 4px; min-width: 200px; }\n'
        '.plan__big-t { font-size: 15px; font-weight: 500; color: rgba(13, 13, 13, .7); }\n'
        '.plan--big .plan__text { flex: 1 1 280px; }\n'
        '.plan--big .btn { flex: none; }')
open(f'{d}/css/style.css', 'w').write(c)
print('plans ok')
