import json,glob,os,re,unicodedata,collections,itertools
HERE=os.path.dirname(os.path.abspath(__file__))
# Heuristic list of well-known chains. Everything NOT here is "unclassified", never "independent":
# independence must be verified by hand (site/search) before publishing.
CHAINS=["gail","black sheep","paul","gaucho","pret","starbucks","costa","nero","wagamama","nando","pizza express","zizzi","ask italian","bill's","dishoom","franco manca","honest burger","leon","itsu","wasabi","greggs","tortilla","wahaca","côte","cote ","brasserie zédel","caffè nero","caffe nero","blank street","joe & the juice","joe and the juice","gourmet burger kitchen","five guys","shake shack","tonkotsu","yo sushi","giraffe","prezzo","carluccio","bella italia","cafe rouge","café rouge","pizza hut","pret a manger","workshop coffee","origin coffee","grind","kaffeine","monmouth","allpress","ozone","caravan","granger","gails","hawksmoor","padella","bao","barrafina","the ivy","sketch"]
# NOTE: several of the entries above (e.g. Monmouth, Allpress, Ozone, Workshop, Kaffeine, Origin, Caravan, Bao, Padella) are small groups, not national chains.
# They are tagged "group" so we do not call them independents; the exact size must be checked.
GROUPS={"monmouth","allpress","ozone","workshop coffee","origin coffee","grind","kaffeine","caravan","granger","padella","bao","barrafina","hawksmoor","sketch"}
DIST={"richmond","twickenham","spitalfields","clapham","hackney","brixton","peckham","camden","greenwich"}
def norm(n):
    s=unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode().lower()
    s=re.sub(r"[’'`]s\b","s",s); s=re.sub(r"[^a-z0-9& ]"," ",s)
    s=re.sub(r"\b(cafe|coffee house|coffee shop|the|london|greenwich|richmond|twickenham|spitalfields|clapham|hackney|brixton|peckham|camden|market stall|branch)\b"," ",s)
    return re.sub(r"\s+"," ",s).strip()
def kind(n):
    s=n.lower()
    for g in GROUPS:
        if g in s: return "group (size to verify)"
    for c in CHAINS:
        if c in s: return "chain (to verify)"
    return "unclassified"
rows=[json.load(open(f)) for f in sorted(glob.glob(HERE+'/raw/*.json'))]
out={"dataset":"2026-12-17-districts-cli","n_answers":len(rows),"cells":{}}
by=collections.defaultdict(list)
for r in rows: by[(r['district'],r['question_type'])].append(r)
for (d,q),rs in sorted(by.items()):
    models=sorted({r['model'] for r in rs}); runs=len(rs)
    c=collections.Counter(); disp={}; per_model=collections.defaultdict(collections.Counter); total=0; kinds=collections.Counter()
    for r in rs:
        seen=set()
        for a in r['answers']:
            k=norm(a['name']);
            if not k or k in seen: continue
            seen.add(k); c[k]+=1; per_model[k][r['model']]+=1; disp.setdefault(k,a['name']); total+=1; kinds[kind(a['name'])]+=1
    top=[{"name":disp[k],"lists":v,"of":runs,"pct":round(100*v/runs),"models_naming":len(per_model[k]),"kind":kind(disp[k])} for k,v in c.most_common(10)]
    one_model=[disp[k] for k,v in c.items() if len(per_model[k])==1 and v>=2][:8]
    out["cells"][f"{d}__{q}"]={"answers":runs,"distinct_names":len(c),"top10":top,"top5_share_pct":round(100*sum(v for _,v in c.most_common(5))/total),"kind_mentions":dict(kinds),"named_by_single_model_2plus":one_model}
json.dump(out,open(HERE+'/analysis-districts-2026-12-17.json','w'),ensure_ascii=False,indent=1)
for k,v in out["cells"].items():
    print(k,"| answers",v["answers"],"| distinct",v["distinct_names"],"| top5 share",v["top5_share_pct"],"%")
    for t in v["top10"][:5]: print("   ",t["pct"],"%",t["name"],"-",t["kind"],"(models:",t["models_naming"],")")
