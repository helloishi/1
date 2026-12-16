# r31_prices.py <projectDir>: new prices (Check £99, Check + Guests £189, Growth £489, Done for you £979),
# "Best place to start" on Check (it becomes the highlighted card), no "+ VAT" anywhere, setup £149 stays
import sys
d = sys.argv[1]

def patch(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        c = s.count(a)
        assert c >= 1, (path, c, a[:100])
        s = s.replace(a, b)
    open(path, 'w').write(s)

PILOT_OLD = '£149 + VAT to start: setup, room cards and your first month. Then £149 + VAT a month by Direct Debit'
PILOT_NEW = '£149 to start: setup, room cards and your first month. Then £149 a month by Direct Debit'

patch(f'{d}/index.html', [
 # In short
 ('From £139, we write the fixes for you.', 'From £189, we write the fixes for you.'),
 ('£149 setup, then £79–£899 a month. Most popular: £139. Big business? Talk to us. All + VAT.',
  '£149 setup, then £99–£979 a month. Best place to start: £99. Big business? Talk to us.'),
 # prices section
 ('<b>Setup – £149 + VAT once.</b> Pilot hotels keep £149 + VAT a month for 12 months.', '<b>Setup – £149 once.</b> Pilot hotels keep £149 a month for 12 months.'),
 ('''        <article class="plan" data-reveal-card="0">
          <div class="plan__head"><h3 class="plan__name">Check</h3></div>
          <div class="plan__price-wrap"><div class="plan__price"><span class="plan__amount">£79</span><span class="plan__per">+ VAT a month</span></div></div>''',
  '''        <article class="plan plan--dark" data-reveal-card="0">
          <div class="plan__head plan__head--badge"><h3 class="plan__name">Check</h3><span class="plan__badge">Best place to start</span></div>
          <div class="plan__price-wrap"><div class="plan__price"><span class="plan__amount">£99</span><span class="plan__per">a month</span></div></div>'''),
 ('<button class="btn btn--l btn--filled btn--full" type="button" data-buy="basic">', '<button class="btn btn--l btn--filled btn--inv btn--full" type="button" data-buy="basic">'),
 ('''        <article class="plan plan--dark" data-reveal-card="1">
          <div class="plan__head plan__head--badge"><h3 class="plan__name">Check + Guests</h3><span class="plan__badge">Most popular</span></div>
          <div class="plan__price-wrap"><div class="plan__price"><span class="plan__then">Setup £149, then</span><span class="plan__amount">£139</span><span class="plan__per">+ VAT a month</span></div></div>''',
  '''        <article class="plan" data-reveal-card="1">
          <div class="plan__head"><h3 class="plan__name">Check + Guests</h3></div>
          <div class="plan__price-wrap"><div class="plan__price"><span class="plan__then">Setup £149, then</span><span class="plan__amount">£189</span><span class="plan__per">a month</span></div></div>'''),
 ('<button class="btn btn--l btn--filled btn--inv btn--full" type="button" data-buy="listen">', '<button class="btn btn--l btn--filled btn--full" type="button" data-buy="listen">'),
 ('<span class="plan__amount">£489</span><span class="plan__per">+ VAT a month</span>', '<span class="plan__amount">£489</span><span class="plan__per">a month</span>'),
 ('<span class="plan__amount">£899</span><span class="plan__per">+ VAT a month</span>', '<span class="plan__amount">£979</span><span class="plan__per">a month</span>'),
 ('you pay for 10 months, not 12 (£1,390 + VAT for Check + Guests).', 'you pay for 10 months, not 12 (£990 for Check, £1,890 for Check + Guests).'),
 # pilot: FAQ, timeline, terms
 (PILOT_OLD, PILOT_NEW),
 ('You start: £149 + VAT · room cards go in', 'You start: £149 · room cards go in'),
 ('<span class="tl__t">£149 + VAT a month</span>', '<span class="tl__t">£149 a month</span>'),
 # modal and footer
 ('Setup £149 + VAT, then £139 + VAT a month', 'Setup £149, then £189 a month'),
 ('All prices are + VAT, charged monthly. Setup is £149 + VAT once.', 'Charged monthly. Setup is £149 once.'),
])

# the pilot timeline's "incl. VAT" legend goes (prices are shown as they are)
s = open(f'{d}/index.html').read()
import re
s, n = re.subn(r'\n\s*<div class="tl__legend"><span class="tl__key"><span class="tl__swatch"></span>£178\.80 a month incl\. VAT</span></div>', '', s)
assert n == 1, n
open(f'{d}/index.html', 'w').write(s)

patch(f'{d}/js/main.js', [
 (PILOT_OLD, PILOT_NEW),
 ('Prices for after the pilot are further down, from £79 + VAT a month.', 'Prices for after the pilot are further down, from £99 a month.'),
 ("basic: ['Check', '£79 + VAT a month', 'Choose Check'],", "basic: ['Check', '£99 a month', 'Choose Check'],"),
 ("listen: ['Check + Guests', 'Setup £149 + VAT, then £139 + VAT a month', 'Start Check + Guests'],", "listen: ['Check + Guests', 'Setup £149, then £189 a month', 'Start Check + Guests'],"),
 ("growth: ['Growth', '£489 + VAT a month', 'Choose Growth'],", "growth: ['Growth', '£489 a month', 'Choose Growth'],"),
 ("fixes: ['Done for you', '£899 + VAT a month', 'Choose Done for you'],", "fixes: ['Done for you', '£979 a month', 'Choose Done for you'],"),
 ("pilot: ['Pilot', 'Setup £149 + VAT once', 'Send', 'Ask about a pilot place'],", "pilot: ['Pilot', 'Setup £149 once', 'Send', 'Ask about a pilot place'],"),
 # prices from the admin (off for now) follow the same rule
 ("price ? price + ' + VAT a month' : 'Custom price'", "price ? price + ' a month' : 'Custom price'"),
 ("el('span.plan__per', '+ VAT a month')", "el('span.plan__per', 'a month')"),
])

for f in ['index.html', 'js/main.js']:
    s = open(f'{d}/{f}').read()
    assert 'VAT' not in s and '£79' not in s and '£139 +' not in s and '£899' not in s and 'Most popular' not in s, f
print('r31 ok')

# r31b: "Start" goes with "Best place to start" (Check); Check + Guests gets "Choose" like the others
patch(f'{d}/index.html', [
 ('data-buy="basic"><span>Choose</span>', 'data-buy="basic"><span>Start</span>'),
 ('data-buy="listen"><span>Start</span>', 'data-buy="listen"><span>Choose</span>'),
])
print('r31b ok')
