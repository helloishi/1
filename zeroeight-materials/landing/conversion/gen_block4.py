ids=set()
def T(i,x,y,words,size=None,weight=None,fill='{ink}',anchor=None):
    assert i not in ids, i; ids.add(i)
    s=f"<text data-claude-text-id='{i}' x='{x}' y='{y}'"
    if size: s+=f" fontSize='{size}'"
    if weight: s+=f" fontWeight='{weight}'"
    if anchor: s+=f" textAnchor='{anchor}'"
    return s+f" fill={fill}>{words}</text>"
def R(x,y,w,h,rx=8,stroke='{edge}',sw='1.25',fill="'none'",fo=None):
    s=f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}' fill={fill}"
    if fo: s+=f" fillOpacity='{fo}'"
    return s+f" stroke={stroke} strokeWidth='{sw}'/>"
def L(x1,y1,x2,y2,stroke='{grid}'):
    return f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke={stroke}/>"
P=[]
P.append(T('title',24,30,'Блок 4: сначала где вас уже называют, потом что исправить',15,600))
P.append(T('subtitle',24,50,'Отель — по умолчанию; у других типов те же компоненты, другой текст. Зелёное — новое.',11.5,None,'{quiet}'))
# table card
P.append("<g data-claude-anchor='table-card'>"+R(24,68,712,332,12))
P.append(T('t-head',40,92,'YOUR HOTEL · 32 ROOMS · SUSSEX GARDENS, PADDINGTON',10.5))
P.append(T('t-ill',720,92,'ILLUSTRATIVE EXAMPLE',10.5,600,'{ink}','end'))
P.append(L(40,102,720,102)+"</g>")
# positive strip
P.append("<g data-claude-anchor='strip-named'>"+R(40,114,680,76,8,'{good}','1.5','{good}','0.12'))
P.append(T('s-title',56,134,'WHERE AI ALREADY NAMES YOU',10.5,600))
P.append(T('s-named',56,162,'Named in 7 of 48',15,600))
P.append(T('s-answers',56,180,'answers'))
P.append(T('s-most',240,148,'Most often',10.5,None,'{quiet}'))
P.append(T('s-q1',240,164,'“Hotel near Paddington for an early'))
P.append(T('s-q2',240,180,'Heathrow flight?” – 4 of 4'))
P.append(T('s-by',520,148,'By assistant',10.5,None,'{quiet}'))
P.append(T('s-gpt',520,164,'ChatGPT 5 of 24',11.5,600))
P.append(T('s-claude',520,180,'Claude 2 of 24',11.5,600)+"</g>")
# column headers
P.append(T('col-says',160,214,'WHAT AI SAYS',10.5,None,'{quiet}'))
P.append(T('col-do',470,214,'WHAT YOU DO',10.5,None,'{quiet}'))
rows=[('right','GETS RIGHT','{good}','1.5','{good}','0.12','Five minutes’ walk from the Heathrow Express.','Keep it. Use it in review replies.'),
      ('wrong','GETS WRONG','{bad}','1.25',"'none'",None,'“Breakfast costs extra.” It’s included.','Correct it on Booking.com and Google.'),
      ('find','DOESN’T FIND','{edge}','1.25',"'none'",None,'Quiet rooms: in 2 of 48. 17 of 40 guests say so.','Confirm it, then add it to Google.'),
      ('quotes','QUOTES','{edge}','1.25',"'none'",None,'Booking.com page: 11 of 48. Your own site: 2.','Add rates and breakfast to your site.')]
y=242
for k,(key,lab,st,sw,fl,fo,says,do) in enumerate(rows):
    g=f"<g data-claude-anchor='row-{key}'>"+R(40,y-15,108,22,11,st,sw,fl,fo)
    g+=T(f'r-{key}-label',94,y,lab,10.5,600,'{ink}','middle')
    g+=T(f'r-{key}-says',160,y,says)
    g+=T(f'r-{key}-do',470,y,do)
    if k<3: g+=L(40,y+19,720,y+19)
    g+="</g>"
    P.append(g); y+=38
# hidden strengths card
P.append("<g data-claude-anchor='hidden-strengths'>"+R(24,420,712,266,12,'{edge}','1.25','{tint}'))
P.append(T('h-eyebrow',40,444,'HIDDEN STRENGTHS',10.5,None,'{quiet}'))
P.append(T('h-ill',720,444,'ILLUSTRATIVE EXAMPLE',10.5,600,'{ink}','end'))
P.append(T('h-head1',40,470,'AI already picks up one of your strengths.',13,600))
P.append(T('h-head2',40,488,'Guests praise three more it barely mentions.',13,600))
P.append(T('h-col-guests',540,516,'GUESTS (OF 40)',10.5,None,'{quiet}','end'))
P.append(T('h-col-ai',690,516,'AI (OF 48)',10.5,None,'{quiet}','end'))
P.append(R(32,529,696,24,6,'{good}','1.25','{good}','0.12'))
hs=[('heathrow','Near the Heathrow Express','11','7'),('quiet','Quiet rooms at the back','17','2'),('breakfast','Breakfast included','13','0'),('luggage','Luggage storage after check-out','9','0')]
y=545
for key,name,g_,a_ in hs:
    P.append(T(f'h-{key}',44,y,name,11.5,600))
    P.append(T(f'h-{key}-g',540,y,g_,11.5,600,'{ink}','end'))
    P.append(T(f'h-{key}-a',690,y,a_,11.5,600,'{ink}','end'))
    y+=28
P.append(R(40,650,470,24,12))
P.append(T('h-chip',52,666,'Keep the first. Add the rest to Google, your site and the passport.',11.5,600)+"</g>")
P.append(T('caption',24,712,'Made-up hotel and numbers. Your free AI check uses real answers about your hotel.',11.5,None,'{quiet}'))
H=736
code=("export default () => { const ink = 'var(--cds-text-primary)', quiet = 'var(--cds-text-secondary)', edge = 'var(--cds-chart-axis)', grid = 'var(--cds-chart-grid)', tint = 'var(--cds-chart-reference-tint)', good = 'var(--cds-chart-status-good)', bad = 'var(--cds-chart-status-critical)'; "
      f"return <svg viewBox='0 0 760 {H}' role='img' aria-label='Блок 4: сначала где вас уже называют, потом что исправить' fontSize='11.5'>{''.join(P)}</svg>; }};")
open('/tmp/claude-0/-home-user-1/14f24d85-c7ed-5815-b438-66138611f9f9/scratchpad/conversion/block4.js','w').write(code)
print(len(code),len(ids))
