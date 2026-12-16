ink="{ink}"; quiet="{quiet}"; edge="{edge}"; accent="{accent}"; tint="{tint}"; grid="{grid}"
ids=set()
def T(i,x,y,words,size=None,weight=None,fill=ink,anchor=None):
    assert i not in ids, i; ids.add(i)
    s=f"<text data-claude-text-id='{i}' x='{x}' y='{y}'"
    if size: s+=f" fontSize='{size}'"
    if weight: s+=f" fontWeight='{weight}'"
    if anchor: s+=f" textAnchor='{anchor}'"
    return s+f" fill={fill}>{words}</text>"
def rect(x,y,w,h,rx=8,stroke=edge,sw='1.25',fill="'none'",fo=None,dash=None):
    s=f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}' fill={fill}"
    if fo: s+=f" fillOpacity='{fo}'"
    if dash: s+=f" strokeDasharray='{dash}'"
    return s+f" stroke={stroke} strokeWidth='{sw}'/>"
P=[]
P.append(T('title',24,30,'Через 90 дней — что измерили, а не что обещали',15,600))
P.append(T('subtitle',24,50,'Цифры дня 1 — пример. Колонку «после» заполнят цифры самого бизнеса, поэтому там «?».',11.5,None,quiet))
# top row: cards 01-04 in miniature
xs=[24,206,388,570]; w4=166
labels=[('c01','01 AI check'),('c02','02 Guest surveys'),('c03','03 Reviews by theme'),('c04','04 Your passport')]
for (i,lab),x in zip(labels,xs):
    P.append(f"<g data-claude-anchor='card-{i}'>"+rect(x,72,w4,40,8,edge,'1.25',(tint if i=='c04' else "'none'"))+T(i,x+12,97,lab,11.5,600)+"</g>")
# time gap
P.append(f"<g data-claude-anchor='gap-90-days'><line x1='380' y1='112' x2='380' y2='150' stroke={edge} strokeWidth='1.25' strokeDasharray='4 5'/><line x1='380' y1='176' x2='380' y2='212' stroke={edge} strokeWidth='1.25' strokeDasharray='4 5'/>"+rect(316,150,128,26,13,edge,'1.25')+"</g>")
P.append(T('gap-label',380,167,'90 days later',11.5,600,ink,'middle'))
def card(prefix,x,num,title,d1,d2,head,cols,rows,foot):
    y=212
    g=[f"<g data-claude-anchor='card-{prefix}'>",rect(x,y,344,276,12)]
    g.append(T(f'{prefix}-num',x+16,y+32,num,20,600))
    g.append(T(f'{prefix}-title',x+16,y+58,title,15,600))
    g.append(T(f'{prefix}-d1',x+16,y+80,d1))
    g.append(T(f'{prefix}-d2',x+16,y+96,d2))
    g.append(rect(x+16,y+110,312,128,8))
    g.append(T(f'{prefix}-head',x+28,y+130,head,10.5,None,quiet))
    g.append(T(f'{prefix}-ill',x+316,y+130,'ILLUSTRATIVE EXAMPLE',10.5,600,ink,'end'))
    g.append(f"<line x1='{x+16}' y1='{y+140}' x2='{x+328}' y2='{y+140}' stroke={grid}/>")
    g.append(T(f'{prefix}-col1',x+236,y+158,cols[0],10.5,None,quiet,'middle'))
    g.append(T(f'{prefix}-col2',x+296,y+158,cols[1],10.5,None,quiet,'middle'))
    yy=y+182
    for k,(lab,lab2,v) in enumerate(rows):
        g.append(T(f'{prefix}-r{k}',x+28,yy,lab))
        if lab2:
            g.append(T(f'{prefix}-r{k}b',x+28,yy+15,lab2))
        g.append(T(f'{prefix}-v{k}',x+236,yy,v,11.5,600,ink,'middle'))
        g.append(T(f'{prefix}-q{k}',x+296,yy,'?',13,600,accent,'middle'))
        yy+= 38 if lab2 else 24
    g.append(T(f'{prefix}-foot',x+16,y+260,foot,10.5,None,quiet))
    g.append("</g>")
    return ''.join(g)
P.append(card('c05',24,'05','What changed in AI','On day 90 we ask the same 12 questions','again. You see what moved, and what didn’t.','SAME 12 QUESTIONS',('DAY 1','DAY 90'),
    [('Named in',None,'7 of 48'),('Wrong facts',None,'3'),('Links to your own site',None,'2 of 48')],'ASKED IN: CHATGPT · CLAUDE'))
P.append(card('c06',392,'06','What guests tell you','Every month the survey asks how guests found','you. “Asked an AI” is counted, not guessed.','FROM YOUR GUEST SURVEY',('MONTH 1','MONTH 3'),
    [('Asked an AI first',None,'2 of 40'),('Problems sorted','before check-out','5 of 6')],'QR IN THE ROOM | AT THE DESK'))
P.append(T('promise',24,516,'We don’t promise more bookings. We show you these numbers every month – including when nothing moved.',11.5,600))
H=540
defs=""
code=("export default () => { const ink = 'var(--cds-text-primary)', quiet = 'var(--cds-text-secondary)', edge = 'var(--cds-chart-axis)', accent = 'var(--cds-chart-categorical-1)', tint = 'var(--cds-chart-reference-tint)', grid = 'var(--cds-chart-grid)'; "
      f"return <svg viewBox='0 0 760 {H}' role='img' aria-label='Через 90 дней — что измерили, а не что обещали' fontSize='11.5'>{''.join(P)}</svg>; }};")
open('/tmp/claude-0/-home-user-1/14f24d85-c7ed-5815-b438-66138611f9f9/scratchpad/conversion/day90.js','w').write(code)
print(len(code),len(ids))
