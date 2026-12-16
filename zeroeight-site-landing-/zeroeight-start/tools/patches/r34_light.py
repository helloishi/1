# r34_light.py <projectDir>: no orange in numbers (they go back to the text colour); peach becomes light —
# white blocks with a 1px line, the languages section on the plain milk page, the "Your business" card on black turns white.
# Orange stays in the pixel art, the zeroeight circle and the "Best place to start" badge.
import sys
d = sys.argv[1]
p = f'{d}/css/style.css'
s = open(p).read()
for a, b in [
    ('.qv__n, .card__num { color: var(--signal); }\n', ''),
    ('#steps .step.is-act .step__num { color: var(--signal); }', '#steps .step.is-act .step__num { color: rgba(14, 14, 16, .22); }'),
    ('.svhome, .strip--setup, .pilot, .db { background: var(--peach) !important; }',
     '.svhome, .strip--setup, .pilot, .db { background: var(--white) !important; border: 1px solid var(--rule); }'),
    ('#ai-demo { padding-block: clamp(48px, 6vw, 88px); background: var(--peach); box-shadow: 0 0 0 100vmax var(--peach); clip-path: inset(0 -100vmax); }\n', ''),
    ('.hub__card--you { fill: var(--peach); stroke: none; }', '.hub__card--you { fill: var(--white); stroke: none; }'),
]:
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)
assert 'var(--peach)' not in s.split('/* r33:')[1].split('--peach: #EBC3A3;')[1], 'peach still used'
open(p, 'w').write(s)
print('r34 ok')
