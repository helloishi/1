# r27b_fix.py <projectDir>: the phone's bottom buttons reach the screen edge; no dash starting a line in the hero; shorter city lists
import sys, os
d = sys.argv[1]
def patch(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80]); s = s.replace(a, b)
    open(path, 'w').write(s)
patch(f'{d}/css/style.css', [('.sv--phone .sv__nav { position: sticky; bottom: 0;', '.sv--phone .sv__nav { position: sticky; bottom: -18px;')])
patch(f'{d}/js/main.js', [
 ("const C_CITY = [['London', 'New York', 'Sydney', 'Dublin'], ['Paris', 'Montréal', 'Brussels', 'Geneva'], ['Berlin', 'Vienna', 'Zurich'],\n"
  "  ['Madrid', 'Mexico City', 'Buenos Aires'], ['Milan', 'Rome', 'Lugano'], ['São Paulo', 'Lisbon', 'Rio de Janeiro'], ['Amsterdam', 'Antwerp', 'Rotterdam'],\n"
  "  ['Shanghai', 'Beijing', 'Singapore'], ['Tokyo', 'Osaka'], ['Seoul', 'Busan'], ['Dubai', 'Riyadh', 'Kuwait City', 'Doha'], ['Mumbai', 'Delhi']];",
  "const C_CITY = [['London', 'New York', 'Sydney'], ['Paris', 'Montréal', 'Brussels'], ['Berlin', 'Vienna', 'Zurich'],\n"
  "  ['Madrid', 'Mexico City', 'Bogotá'], ['Milan', 'Rome', 'Lugano'], ['São Paulo', 'Lisbon'], ['Amsterdam', 'Antwerp'],\n"
  "  ['Shanghai', 'Beijing', 'Singapore'], ['Tokyo', 'Osaka'], ['Seoul', 'Busan'], ['Dubai', 'Riyadh', 'Kuwait', 'Doha'], ['Mumbai', 'Delhi']];"),
 ("el('span.model__from', (i ? 'from ' : 'locals and visitors: ') + C_CITY[i].join(', '))", "el('span.model__from', 'from ' + C_CITY[i].join(', '))"),
])
print('r27b ok')
