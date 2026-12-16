"""Rebuild local meeting handouts and empty experiment trackers. No network or sending."""
from pathlib import Path
import csv
import html

ROOT = Path(__file__).resolve().parent
OFFERS = ROOT / 'offers'
TEMPLATES = ROOT / 'templates'
OFFERS.mkdir(exist_ok=True)
TEMPLATES.mkdir(exist_ok=True)

PROPERTIES = [
    dict(slug='zeroeight-hotel', name='Your hotel', label='For small London hotels',
         title='A clearer start.\nA simpler route to help.',
         context='A focused test for hotel teams who want guests to find useful information and raise small requests while they are still staying.',
         hypothesis='Choose one recurring question or missed handoff from your own recent experience. We will test that one process with your team.',
         topic='arrival information or an in-stay request',
         questions=['Which recent guest situation would you most like to handle differently?', 'How does your current system handle it today?', 'Who can act on requests, and during which hours?', 'What result would make continuing worthwhile?'],
         source=None),
    dict(slug='seraphine', name='Seraphine Hammersmith', label='A discussion prepared for Seraphine',
         title='Help guests settle in.\nKeep requests with the right shift.',
         context='Your website describes accommodation across two buildings. Clear arrival information is one practical place to examine together.',
         hypothesis='Does your current arrival message already solve this? If so, we can focus instead on one request that needs a clearer handoff between shifts.',
         topic='the right arrival information and a clear route to help',
         questions=['Which arrival details do guests most often ask you to repeat?', 'Do your current messages make the correct entrance clear?', 'What happens when a request crosses a shift change?', 'Which change would be worth paying to keep?'],
         source=('Hotel website', 'https://www.seraphinehammersmith.co.uk/en/')),
    dict(slug='st-pauls', name='St Paul’s Hotel', label='A discussion prepared for St Paul’s',
         title='Make the next step\neasy for your guests.',
         context='A discussion about how staying guests find hotel information and reach the right person when they need help.',
         hypothesis='Start with one recent example from your team. If discovering a hotel service is the priority, test that separately from handling a guest request.',
         topic='one guest request or one hotel-service discovery step',
         questions=['Which guest request most often reaches the team too late?', 'What does your current guest communication already do well?', 'If a service is promoted, who confirms availability and records the sale?', 'Who would approve the pilot and judge its result?'],
         source=None),
    dict(slug='temple-lodge', name='Temple Lodge Club', label='A discussion prepared for Temple Lodge',
         title='A calm arrival.\nThe right information at hand.',
         context='Your website introduces a new booking system and describes a peaceful guesthouse. We would first look at what your existing arrival messages already cover.',
         hypothesis='If first-time guests still need the same details explained again, test a clearer route to that information, with help available from your team.',
         topic='first-time arrival information and the route to assistance',
         questions=['Which questions remain after the new booking-system messages?', 'How are room-specific arrangements explained before arrival?', 'Who receives a request outside staffed reception hours?', 'Would this be a one-off setup or an ongoing need?'],
         source=('Guesthouse website', 'https://templelodgeclub.com/')),
    dict(slug='second-nature', name='Second Nature Chiswick', label='Exploratory brief · separate from the small-hotel cohort',
         title='Help guests find\nthe explanation you already have.',
         context='You already explain the move from room2 to Second Nature on your website. The useful question is whether returning guests see it at the right moment.',
         hypothesis='Map one existing booking-to-arrival path and check which questions remain. This is a scoped discussion for a larger property, subject to the group’s approval.',
         topic='one communication step for returning guests',
         questions=['Where do returning guests see the name-change explanation?', 'What questions remain after that communication?', 'Who owns this guest journey across the group?', 'What would demonstrate that an extra service is unnecessary?'],
         source=('Existing name-change explanation', 'https://www.staysecondnature.com/youre-in-the-right-place')),
]

CSS = '''
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; background: #e7e5df; color: #172b35; font-family: Arial, sans-serif; }
.page { width: 210mm; height: 297mm; padding: 17mm 18mm 19mm; position: relative; background: #faf8f2; page-break-after: always; }
.page:last-child { page-break-after: auto; }
.top { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #ccd2cc; padding-bottom:5mm; }
.brand { font-weight:800; font-size:22pt; letter-spacing:-1px; }
.brand span { font-size:10pt; letter-spacing:2px; margin-left:3mm; }
.tag { color:#526661; font-size:8pt; text-transform:uppercase; letter-spacing:1px; text-align:right; max-width:90mm; }
.eyebrow { font-size:9pt; color:#8c4a29; text-transform:uppercase; letter-spacing:1.4px; margin:8mm 0 3mm; }
h1 { font-family:Georgia,serif; font-weight:400; font-size:31pt; line-height:1.13; margin:0 0 5mm; letter-spacing:-.6px; }
h2 { font-family:Georgia,serif; font-size:23pt; line-height:1.16; font-weight:400; margin:7mm 0 5mm; }
h3 { font-size:11pt; margin:0 0 2.5mm; }
p { font-size:10.5pt; line-height:1.5; margin:0 0 3mm; }
.lede { font-size:12pt; line-height:1.45; }
.context { border-left:3px solid #a15a37; padding:1mm 0 1mm 4mm; margin:6mm 0; }
.context p { font-size:10pt; }
.muted { color:#556963; }
.steps { display:grid; grid-template-columns:repeat(3,1fr); gap:4mm; margin:5mm 0; }
.step { border-top:1px solid #afbab2; padding-top:3mm; }
.num { color:#9b5734; display:block; font-size:9pt; margin-bottom:2mm; }
.step p { font-size:9.5pt; line-height:1.4; }
.preview { background:#e9eee7; padding:5mm; margin:5mm 0; border-radius:2mm; }
.preview .kicker { font-size:8pt; text-transform:uppercase; letter-spacing:1px; margin-bottom:3mm; }
.chips { display:flex; gap:2mm; margin-top:3mm; }
.chip { border:1px solid #aab9ad; border-radius:6mm; font-size:9pt; padding:2mm 3mm; background:#fafbf7; }
.proof { padding:4mm 0; border-top:1px solid #ccd2cc; }
.small { font-size:8.5pt; line-height:1.45; }
.footer { position:absolute; left:18mm; right:18mm; bottom:10mm; border-top:1px solid #ccd2cc; padding-top:3mm; display:flex; justify-content:space-between; color:#526661; font-size:8pt; }
.pricebox { display:grid; grid-template-columns:1fr 1fr; gap:5mm; padding:5mm; background:#172f37; color:#fff; margin:4mm 0; border-radius:2mm; }
.pricebox strong { display:block; font-size:25pt; margin-bottom:1mm; }
.pricebox p { font-size:9pt; margin:0; }
.questions { margin-top:4mm; }
.question { display:grid; grid-template-columns:6mm 1fr; gap:2mm; margin-bottom:3mm; }
.question p { font-size:9.5pt; margin-bottom:1.5mm; }
.line { height:5mm; border-bottom:1px solid #c5cdc4; }
.next { margin-top:4mm; padding:4mm; border:1px solid #abb8ae; }
a { color:inherit; text-decoration:none; }
@media screen { .page { margin:8mm auto; box-shadow:0 2mm 9mm #0002; } }
'''

def e(s):
    return html.escape(s)

for p in PROPERTIES:
    context_source = ''
    if p['source']:
        label, url = p['source']
        context_source = f'<p class="small muted">Context: <a href="{e(url)}">{e(label)}</a> · checked 8 September 2026.</p>'
    questions = ''.join(f'<div class="question"><span class="num">{i:02}</span><div><p>{e(q)}</p><div class="line"></div></div></div>' for i,q in enumerate(p['questions'],1))
    title = '<br>'.join(e(x) for x in p['title'].split('\n'))
    document = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Zero Eight — {e(p['name'])} — pilot proposal</title><style>{CSS}</style></head><body>
<section class="page">
 <div class="top"><div class="brand">08<span>ZERO EIGHT</span></div><div class="tag">Pilot proposal · for discussion<br>8 September 2026</div></div>
 <p class="eyebrow">{e(p['name'])}</p><h1>{title}</h1>
 <p class="lede">One useful guest journey. A clear handoff to your team. A short test with an agreed result.</p>
 <div class="context"><p>{e(p['context'])}</p><p class="muted">{e(p['hypothesis'])}</p></div>
 <div class="steps">
  <div class="step"><span class="num">01 / INFORM</span><h3>Useful details first</h3><p>Guests find the essentials for their stay. No survey is required to see the information.</p></div>
  <div class="step"><span class="num">02 / CONNECT</span><h3>A simple route to help</h3><p>A short request reaches the agreed person or shift through the channel your team uses.</p></div>
  <div class="step"><span class="num">03 / CHECK</span><h3>See what happened</h3><p>Record the response and ask whether it helped. Review one practical improvement each week.</p></div>
 </div>
 <div class="preview"><p class="kicker">Illustrative guest screen · to adapt together</p><h3>Have you found what you need for your stay?</h3><div class="chips"><span class="chip">I’m all set</span><span class="chip">I need some help</span><span class="chip">Skip</span></div><p class="small muted" style="margin-top:3mm;margin-bottom:0">Help remains easy to find. Your team agrees the response hours and handles the request.</p></div>
 <div class="proof"><h3>What we would measure</h3><p>Choose a result that matters here: fewer repeated explanations, a clearer handoff, or requests resolved before departure. Count staff time as well.</p><p class="small muted">This proposal describes a test. It does not claim that these problems exist at your property or promise an increase in ratings or bookings.</p></div>
 {context_source}
 <div class="footer"><span>{e(p['label'])}</span><span>01 / 02</span></div>
</section>
<section class="page">
 <div class="top"><div class="brand">08<span>ZERO EIGHT</span></div><div class="tag">{e(p['name'])}<br>Scope and decision</div></div>
 <h2>A 30-day test.<br>One decision at the end.</h2>
 <p>Start with <strong>{e(p['topic'])}</strong>. We agree the scope before starting, then use your existing tools where they fit.</p>
 <div class="steps">
  <div class="step"><span class="num">DAYS 1–7</span><h3>Agree &amp; set up</h3><p>Choose the task, record a baseline, approve the information and test the handoff.</p></div>
  <div class="step"><span class="num">DAYS 8–21</span><h3>Use &amp; observe</h3><p>Run one guest flow, track real requests and review the result with your team.</p></div>
  <div class="step"><span class="num">DAYS 22–30</span><h3>Review &amp; decide</h3><p>Check outcomes and workload. Continue only if the service earns its place.</p></div>
 </div>
 <div class="pricebox"><div><strong>£149</strong><p>Proposed first 30-day cycle<br>Setup and four short reviews</p></div><div><strong>£99 / month</strong><p>Proposed continuation<br>A separate decision; no automatic renewal</p></div></div>
 <p class="small muted">For one agreed process at one property. Any applicable VAT is confirmed on the invoice. Third-party licences and custom PMS integration are outside this scope. The hotel approves content and provides staff to act during agreed hours.</p>
 <h3 style="margin-top:5mm">Four questions to shape the right test</h3>
 <div class="questions">{questions}</div>
 <div class="next"><h3>The next step</h3><p class="small">Agree one task, one responsible person, one measure and a start date. If your current setup already does the job, there may be nothing to add.</p><p style="margin:0;font-size:10pt"><strong>Kir · Zero Eight</strong> &nbsp; <a href="mailto:hello@zeroeight.app">hello@zeroeight.app</a><br><a href="tel:+447586533390">07586 533390</a></p></div>
 <div class="footer"><span>Discussion draft · scope and start date to be agreed</span><span>02 / 02</span></div>
</section></body></html>'''
    (OFFERS / f"{p['slug']}-pilot-en.html").write_text(document)

trackers = {
 'leads.csv': ['lead_id','hotel_name','website','area','room_count','room_count_source','guest_capacity','capacity_confirmed','segment_hypothesis','contact_role','decision_maker_confirmed','pms','crm_guest_messaging','feedback_tool','stack_evidence','contact_source','stage','recent_case_evidence','offer_version','pilot_price_gbp','offered_at','paid_at','paid_amount_gbp','start_date','decision_due','renewed_at','loss_reason_verbatim','next_action','next_action_due','owner','notes'],
 'interviews.csv': ['interview_id','lead_id','date','role','recording_permission','notes_reference','dominant_job','context','trigger','current_solution','expected_outcome','success_criteria_order','frequency_reported','budget_reported','cost_evidence_type','exact_quote_reference','supporting_evidence','refuting_evidence','unknowns','offer_version','offer_price_gbp','decision','reason_verbatim','next_action','due_date'],
 'pilot-events.csv': ['event_id','property_id','stay_pseudonym','case_id','event_type','occurred_at_utc','channel','test_event','within_staffed_hours','category','owner_role','delivery_status','first_human_response_at_utc','action_at_utc','guest_confirmed_at_utc','departure_at_utc','guest_outcome','staff_minutes','zeroeight_minutes','direct_cost_gbp','evidence_reference'],
}
for filename, fields in trackers.items():
    path = TEMPLATES / filename
    # Preserve working data if the script is rerun after interviews start.
    if not path.exists():
        with path.open('w',newline='') as f:
            csv.writer(f).writerow(fields)
print(f'Built {len(PROPERTIES)} HTML handouts; created missing empty trackers.')
