import json
L, R, W = 24, 396, 340
ink="{ink}"; quiet="{quiet}"; edge="{edge}"; accent="{accent}"; tint="{tint}"; grid="{grid}"
out=[]
ids=set()
def T(i, x, y, words, size=None, weight=None, fill=ink, anchor=None):
    assert i not in ids, i; ids.add(i)
    a=f"<text data-claude-text-id='{i}' x='{x}' y='{y}'"
    if size: a+=f" fontSize='{size}'"
    if weight: a+=f" fontWeight='{weight}'"
    if anchor: a+=f" textAnchor='{anchor}'"
    a+=f" fill={fill}>{words}</text>"
    return a
def rect(x,y,w,h,rx=8,stroke=edge,sw='1.25',fill="'none'",fo=None):
    s=f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}' fill={fill}"
    if fo: s+=f" fillOpacity='{fo}'"
    s+=f" stroke={stroke} strokeWidth='{sw}'/>"
    return s
parts=[]
parts.append(T('title',24,30,'От двух полей до разговора с основателем — четыре экрана',15,600))
parts.append(T('subtitle',24,50,'Пример — отель. Подсвечено — выход к основателю: позвонить или ответить на письмо.',11.5,None,quiet))
# Row 1
t=96
parts.append(T('f1-label',L,t-12,'1 · Первый экран, телефон',13,600))
g=[f"<g data-claude-anchor='screen-hero'>", rect(L,t,W,440,12)]
g.append(T('f1-logo',L+16,t+28,'08 zeroeight',13,600))
g.append(rect(L+204,t+12,120,24,12))
g.append(T('f1-pill',L+264,t+28,'Free AI check',11.5,None,ink,'middle'))
g.append(T('f1-eyebrow',L+16,t+56,'FOR INDEPENDENT LONDON HOTELS',10.5,None,quiet))
g.append(T('f1-h1',L+16,t+82,'Does AI mention your brand?',15,600))
g.append(T('f1-sub1',L+16,t+104,'We ask ChatGPT and Claude 48 times, not once.'))
g.append(T('f1-sub2',L+16,t+120,'See who they name instead of you, what they get'))
g.append(T('f1-sub3',L+16,t+136,'wrong, and what to fix first.'))
g.append(rect(L+16,t+150,308,32,6))
g.append(T('f1-field1',L+28,t+170,'Hotel name and street',11.5,None,quiet))
g.append(rect(L+16,t+190,308,32,6))
g.append(T('f1-field2',L+28,t+210,'Email',11.5,None,quiet))
g.append(rect(L+16,t+230,308,36,18,ink,'1.5'))
g.append(T('f1-button',L+170,t+253,'Get my free AI check',13,600,ink,'middle'))
g.append(f"<circle cx='{L+30}' cy='{t+298}' r='12' fill='none' stroke={edge} strokeWidth='1.25'/>")
g.append(T('f1-free',L+50,t+292,'Free, no card, nothing to cancel.',11.5,600))
g.append(T('f1-pdf',L+50,t+308,'One PDF, read by me before it’s sent –'))
g.append(T('f1-founder',L+50,t+324,'[Name], founder.'))
g.append(T('f1-ask-label',L+16,t+352,'Some people now ask AI:',10.5,None,quiet))
g.append(rect(L+16,t+360,270,44,10))
g.append(T('f1-bubble1',L+28,t+378,'“Quiet hotel near Paddington with'))
g.append(T('f1-bubble2',L+28,t+394,'breakfast included?”'))
g.append(T('f1-sample',L+16,t+426,'See a sample check (PDF)',11.5,None,quiet))
g.append("</g>")
parts += g
g=[f"<g data-claude-anchor='screen-sent'>", rect(R,t,W,440,12)]
parts.append(T('f2-label',R,t-12,'2 · После отправки — на месте формы',13,600))
g.append(T('f2-done1',R+16,t+32,'Done. Your AI check for',13,600))
g.append(T('f2-done2',R+16,t+50,'[Hotel name] is on its way.',13,600))
g.append(T('f2-by1',R+16,t+78,'By Tuesday 27 October: one email to [email],'))
g.append(T('f2-by2',R+16,t+94,'from [name]@zeroeight.co.uk, read by me first.'))
g.append(T('f2-yours1',R+16,t+118,'After that, it’s yours.'))
g.append(T('f2-yours2',R+16,t+134,'No card, nothing to cancel.'))
g.append(rect(R+16,t+152,308,108,8,edge,'1',tint))
g.append(T('f2-try',R+28,t+174,'Try one now',13,600))
g.append(T('f2-try1',R+28,t+194,'Ask ChatGPT: “Quiet hotel near [street] with'))
g.append(T('f2-try2',R+28,t+210,'breakfast included?” Are you named?'))
g.append(T('f2-try3',R+28,t+226,'Ask again tomorrow – the list can change.'))
g.append(T('f2-try4',R+28,t+242,'That’s why your check asks 48 times.'))
g.append(rect(R+16,t+276,308,48,8,accent,'2',accent,'0.12'))
g.append(T('f2-call1',R+28,t+296,'Questions? Call or WhatsApp me on [phone].'))
g.append(T('f2-call2',R+28,t+312,'– [Name]'))
g.append(T('f2-pilot',R+16,t+350,'Pilot terms ↓',11.5,None,quiet))
g.append("</g>")
parts += g
parts.append(f"<g data-claude-anchor='arrow-1-2'><line x1='{L+W}' y1='{t+220}' x2='{R-2}' y2='{t+220}' stroke={edge} strokeWidth='1.25' markerEnd='url(#path-arrow)'/></g>")
parts.append(T('f1-meaning',L,t+462,'Смысл: свой вопрос и своя улица, лицо, нет подвоха',11.5,None,quiet))
parts.append(T('f2-meaning',R,t+462,'Смысл: дата и вопрос, который можно задать самому',11.5,None,quiet))
# Row 2
t2=t+510
parts.append(T('f3-label',L,t2-12,'3 · Письмо через минуту — от основателя',13,600))
g=[f"<g data-claude-anchor='screen-confirmation'>", rect(L,t2,W,364,12)]
g.append(T('f3-from',L+16,t2+26,'From: [Name], zeroeight',11.5,None,quiet))
g.append(T('f3-subject',L+16,t2+44,'Subject: Got it: your AI check for [Hotel name]',11.5,None))
g.append(f"<line x1='{L+16}' y1='{t2+56}' x2='{L+324}' y2='{t2+56}' stroke={grid}/>")
g.append(T('f3-hi',L+16,t2+78,'Hi,'))
g.append(T('f3-b1',L+16,t2+98,'Thanks – I’ve got your request for [Hotel name].'))
g.append(T('f3-b2',L+16,t2+114,'I’ll ask ChatGPT and Claude 12 questions people'))
g.append(T('f3-b3',L+16,t2+130,'might ask, twice each, read all 48 answers'))
g.append(T('f3-b4',L+16,t2+146,'myself and email you by Tuesday 27 October.'))
g.append(rect(L+16,t2+160,308,62,8,accent,'2',accent,'0.12'))
g.append(T('f3-q1',L+28,t2+180,'One thing would help: what do guests most'))
g.append(T('f3-q2',L+28,t2+196,'often ask you before they book? Reply with it'))
g.append(T('f3-q3',L+28,t2+212,'and I’ll make it one of your 12 questions.'))
g.append(T('f3-sig1',L+16,t2+246,'[Name]'))
g.append(T('f3-sig2',L+16,t2+262,'zeroeight · [mobile]'))
g.append(T('f3-sig3',L+16,t2+278,'[company line]',11.5,None,quiet))
g.append("</g>")
parts += g
parts.append(T('f4-label',R,t2-12,'4 · Через 2 рабочих дня — находки в письме',13,600))
g=[f"<g data-claude-anchor='screen-results'>", rect(R,t2,W,364,12)]
g.append(T('f4-from',R+16,t2+26,'From: [Name], zeroeight',11.5,None,quiet))
g.append(T('f4-subject1',R+16,t2+44,'Subject: [Hotel name]: what ChatGPT and Claude',11.5,None))
g.append(T('f4-subject2',R+16,t2+60,'said on [date]',11.5,None))
g.append(f"<line x1='{R+16}' y1='{t2+72}' x2='{R+324}' y2='{t2+72}' stroke={grid}/>")
g.append(T('f4-hi',R+16,t2+94,'Hi,'))
g.append(T('f4-b1',R+16,t2+114,'Your check is attached. Three things stand out:'))
g.append(T('f4-n1',R+16,t2+134,'– You’re named in [5] of 48 answers;'))
g.append(T('f4-n2',R+28,t2+150,'[Hotel A] in [19].'))
g.append(T('f4-w1',R+16,t2+170,'– [3] answers say breakfast costs extra.'))
g.append(T('f4-w2',R+28,t2+186,'Is that right?'))
g.append(T('f4-f1',R+16,t2+206,'– Fix first: breakfast on Booking.com.'))
g.append(T('f4-f2',R+28,t2+222,'The text to paste is on page 1.'))
g.append(rect(R+16,t2+236,308,48,8,accent,'2',accent,'0.12'))
g.append(T('f4-talk1',R+28,t2+256,'If you’d like, I’ll go through it with you'))
g.append(T('f4-talk2',R+28,t2+272,'in 15 minutes. Reply with a time.'))
g.append(T('f4-pilot1',R+16,t2+306,'What I charge for is a 90-day pilot for ten'))
g.append(T('f4-pilot2',R+16,t2+322,'hotels. No rush.'))
g.append(T('f4-stop',R+16,t2+346,'Reply “no thanks” and I won’t email again.',11.5,None,quiet))
g.append("</g>")
parts += g
parts.append(f"<g data-claude-anchor='arrow-3-4'><line x1='{L+W}' y1='{t2+190}' x2='{R-2}' y2='{t2+190}' stroke={edge} strokeWidth='1.25' markerEnd='url(#path-arrow)'/></g>")
parts.append(T('f3-meaning',L,t2+386,'Смысл: живой человек; ответить проще, чем позвонить',11.5,None,quiet))
parts.append(T('f4-meaning',R,t2+386,'Смысл: польза видна без PDF; разговор — по желанию',11.5,None,quiet))
H=t2+386+24
defs="<defs><marker id='path-arrow' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M0 0L10 5L0 10z' fill={edge}/></marker></defs>"
body=''.join(parts)
code=("export default () => { const ink = 'var(--cds-text-primary)', quiet = 'var(--cds-text-secondary)', edge = 'var(--cds-chart-axis)', accent = 'var(--cds-chart-categorical-1)', tint = 'var(--cds-chart-reference-tint)', grid = 'var(--cds-chart-grid)'; "
      f"return <svg viewBox='0 0 760 {H}' role='img' aria-label='От двух полей до разговора с основателем — четыре экрана' fontSize='11.5'>{defs}{body}</svg>; }};")
open('/tmp/claude-0/-home-user-1/14f24d85-c7ed-5815-b438-66138611f9f9/scratchpad/conversion/widget.js','w').write(code)
print(len(code), H, len(ids))
