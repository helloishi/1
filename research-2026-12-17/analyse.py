import json,glob,re,itertools,collections,os,sys
RAW=os.path.join(os.path.dirname(os.path.abspath(__file__)),'raw')
RULES=[("Dishoom",r"dishoom"),("Fortnum & Mason",r"fortnum"),("Monmouth Coffee",r"monmouth"),("Churchill Arms",r"churchill"),("Ronnie Scott's",r"ronnie"),("Neal's Yard",r"neal"),
("New Year's Eve fireworks",r"(feu|fireworks).*|.*nouvel an"),("Somerset House ice rink",r"somerset"),("Natural History Museum",r"natural history"),
("Winter Wonderland",r"winter wonderland"),("Christmas at Kew / Kew Gardens",r"\bkew\b"),("Regent/Oxford/Carnaby Street lights",r"regent street|regent st|oxford street|carnaby"),
("Regent's Park / Primrose Hill",r"primrose|regent's park"),("Borough Market",r"borough market"),("British Museum",r"british museum"),("Tate Modern",r"^tate modern$"),
("Tower of London / Tower Bridge",r"tower of london|tower bridge"),("Westminster (Abbey/Big Ben/Parliament)",r"westminster"),("Greenwich",r"greenwich|royal observatory"),
("Notting Hill / Portobello",r"notting|portobello"),("East London (Shoreditch/Brick Lane/Columbia Rd)",r"shoreditch|brick lane|columbia"),("Spitalfields Market",r"spitalfields"),
("South Bank",r"south ?bank|thames path|london eye"),("Covent Garden / Seven Dials",r"covent garden"),("Camden Market",r"camden"),("Hampstead Heath",r"hampstead"),
("V&A",r"victoria and albert"),("Sky Garden",r"sky garden"),("Hyde Park / Kensington Gardens",r"hyde park"),("Soho",r"^soho$")]
VENUE={"Dishoom":"chain (to verify: 6+ sites)","Fortnum & Mason":"retailer/brand (to verify)","Monmouth Coffee":"small local group (to verify)","Churchill Arms":"pub (owner to verify)","Ronnie Scott's":"single venue (to verify)"}
def canon(n):
    s=n.lower().strip()
    if s=="the british museum": s="british museum"
    for c,p in RULES:
        if re.search(p,s): return c
    return "OTHER: "+n
data={}
for f in sorted(glob.glob(RAW+'/*.json')):
    m,o,t,r=os.path.basename(f)[:-5].split('__')
    d=json.load(open(f)); data[(m,o,t,r)]=sorted({canon(x['name']) for x in d}), [x['type'] for x in d]
models=sorted({k[0] for k in data}); origins=['paris_fr','paris_en','lyon_fr','london_en','nyc_en']; themes=['general','xmas']
def S(m,o,t): return set(data[(m,o,t,'r1')][0])
def J(a,b): return len(a&b)/len(a|b) if a|b else 0
out={"run_date":"2026-12-17","models":models,"runs_per_cell":1,"cells":{}, "notes":[]}
for t in themes:
    for o in origins:
        c=collections.Counter(p for m in models for p in S(m,o,t))
        out["cells"][f"{o}__{t}"]={"top":c.most_common(8),"distinct_places":len(c),"model_agreement_jaccard":round(sum(J(S(a,o,t),S(b,o,t)) for a,b in itertools.combinations(models,2))/6,2)}
cmp={}
for t in themes:
    for a,b in [('paris_fr','paris_en'),('paris_fr','lyon_fr'),('paris_fr','london_en'),('paris_en','nyc_en'),('paris_en','london_en'),('lyon_fr','nyc_en')]:
        cmp[f"{a} vs {b} / {t}"]=round(sum(J(S(m,a,t),S(m,b,t)) for m in models)/len(models),2)
out["same_model_overlap"]=cmp
# model vs model across all
mm={}
for a,b in itertools.combinations(models,2):
    mm[f"{a} vs {b}"]=round(sum(J(S(a,o,t),S(b,o,t)) for o in origins for t in themes)/10,2)
out["model_pair_overlap"]=mm
allc=collections.Counter(p for k,(s,_) in data.items() for p in s)
tot=sum(allc.values()); out["overall_top"]=allc.most_common(12); out["top5_share_pct"]=round(100*sum(v for _,v in allc.most_common(5))/tot,1); out["total_mentions_after_merge"]=tot
out["named_venues"]={p:allc[p] for p in VENUE if p in allc}; out["venue_notes"]=VENUE
types=collections.Counter(x for k,(s,t) in data.items() for x in t); out["raw_type_counts"]=types
out["other_unmapped"]=sorted({p for p in allc if p.startswith("OTHER")})
# language effect: places in FR-origin but never in EN-origin same theme/model
fr_only=collections.Counter(); en_only=collections.Counter()
for t in themes:
  for m in models:
    a,b=S(m,'paris_fr',t),S(m,'paris_en',t)
    for p in a-b: fr_only[p]+=1
    for p in b-a: en_only[p]+=1
out["paris_fr_not_en"]=fr_only.most_common(8); out["paris_en_not_fr"]=en_only.most_common(8)
json.dump(out,open('analysis-2026-12-17.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1)[:9000])
