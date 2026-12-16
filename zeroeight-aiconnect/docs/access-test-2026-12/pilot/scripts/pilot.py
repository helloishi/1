# Runs the pilot: each question for each venue, twice. One model, no tools, no web search.
import sys, json, subprocess, datetime, pathlib, concurrent.futures as cf
base = pathlib.Path(sys.argv[1]); empty = sys.argv[2]
venues = [l.split('\t') for l in (base/'venues.tsv').read_text().strip().splitlines()]
qs = [l.split('\t') for l in (base/'questions.tsv').read_text().strip().splitlines()]
jobs = [(v, q, r) for v in venues for q in qs for r in (1, 2)]
def run(job):
    (vid, vname), (qid, qt), rep = job
    out = base/'answers'/f'{vid}-{qid}-r{rep}.json'
    if out.exists(): return out.name
    text = qt.replace('{venue}', vname.strip())
    cmd = ['claude', '-p', text, '--model', 'sonnet', '--tools', '', '--setting-sources', '',
           '--no-session-persistence', '--system-prompt', 'You are a helpful assistant.']
    t0 = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    p = subprocess.run(cmd, cwd=empty, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=300)
    out.write_text(json.dumps({'venue': vid, 'question': qid, 'repeat': rep, 'asked': text,
        'askedAt': t0, 'model': 'claude -p --model sonnet (Claude Code 2.1.332), no tools, no web search',
        'exit': p.returncode, 'answer': p.stdout.strip(), 'stderr': p.stderr.strip()[:500]}, indent=1))
    return out.name
with cf.ThreadPoolExecutor(6) as ex:
    for n in ex.map(run, jobs): print(n, flush=True)
