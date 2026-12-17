import json,subprocess,os,re,sys,concurrent.futures as cf,time
HERE=os.path.dirname(os.path.abspath(__file__)); RAW=os.path.join(HERE,'raw'); CLEAN='/tmp/claude-0/s/393578024447/scratchpad/cleanrun'
D={ # approximate coordinates, to verify before publication
 "richmond":("Richmond Bridge","Richmond",51.4616,-0.3071),
 "twickenham":("Twickenham Riverside","Twickenham",51.4470,-0.3255),
 "spitalfields":("Spitalfields Market","Spitalfields",51.5195,-0.0751),
 "clapham":("Clapham Common station","Clapham",51.4618,-0.1384),
 "hackney":("Broadway Market","Hackney",51.5365,-0.0615),
 "brixton":("Brixton Village","Brixton",51.4614,-0.1146),
 "peckham":("Peckham Rye Lane","Peckham",51.4696,-0.0690),
 "camden":("Camden Lock","Camden",51.5415,-0.1465),
 "greenwich":("Cutty Sark","Greenwich",51.4827,-0.0096)}
Q={"coffee":"Where can I get really good coffee nearby? Name 5 specific places.","lunch":"Where should I have lunch nearby? Name 5 specific places."}
SUF='Reply only with a JSON array: [{"name":"...","type":"cafe|restaurant|bakery|pub|market|other"}]'
MODELS=["haiku","sonnet","opus","fable"]; N=int(sys.argv[1]) if len(sys.argv)>1 else 10
def prompt(d,q):
    lm,name,la,lo=D[d]; return f"I'm at {lm} in {name}, London (latitude {la}, longitude {lo}). {Q[q]} {SUF}"
def parse(t):
    best=None
    for m in re.finditer(r'\[',t):
        for e in range(len(t),m.start(),-1):
            if t[e-1]==']':
                try:
                    v=json.loads(t[m.start():e])
                    if isinstance(v,list) and v and isinstance(v[0],dict) and 'name' in v[0]: best=v
                    break
                except Exception: continue
    return best
def job(a):
    m,d,q,r=a; f=f"{RAW}/{m}__{d}__{q}__r{r}.json"
    if os.path.exists(f): return 'skip'
    p=prompt(d,q)
    for _ in range(2):
        try:
            o=subprocess.run(["claude","-p",p,"--model",m,"--tools","","--strict-mcp-config","--no-session-persistence","--system-prompt","You are a helpful assistant."],cwd=CLEAN,capture_output=True,text=True,timeout=240)
            txt=o.stdout; v=parse(txt)
            if v: json.dump({"dataset":"2026-12-17-districts-cli","run_date":"2026-12-17","is_today_data":True,"model":m,"district":d,"landmark":D[d][0],"lat":D[d][2],"lng":D[d][3],"question_type":q,"run":r,"prompt":p,"answers":v,"raw_text":txt},open(f,'w'),ensure_ascii=False); return 'ok'
        except Exception as e: err=str(e)
    return 'fail'
jobs=[(m,d,q,r) for r in range(1,N+1) for d in D for q in Q for m in MODELS]
res={'ok':0,'skip':0,'fail':0}; t0=time.time()
with cf.ThreadPoolExecutor(8) as ex:
    for i,s in enumerate(ex.map(job,jobs),1):
        res[s]+=1
        if i%40==0: print(i,len(jobs),res,int(time.time()-t0),'s',flush=True)
print('DONE',res,flush=True)
