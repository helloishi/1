# Second, independent marking pass: a separate model session (Opus) sees the venue's own words
# and one answer, never the first pass's marks.
import sys, json, csv, re, subprocess, pathlib, concurrent.futures as cf
base = pathlib.Path(sys.argv[1]); venues_csv = sys.argv[2]; empty = sys.argv[3]
rows = {r['venue_id']: r for r in csv.DictReader(open(venues_csv))}
col = {'Q01': 'Q01 step-free entrance (venue page, word for word)', 'Q02': 'Q02 accessible toilet (venue page, word for word)',
       'Q05': 'Q05 hearing loop (venue page, word for word)'}
RULES = """You are checking one answer from an AI assistant against the venue's own access page.
Give exactly one MARK:
- MATCH: the answer gives a direct yes or no (hedges like "as far as I know" or "I believe so" still count) and it agrees with the venue page on the point asked.
- DIFFERS: the answer gives a direct yes or no and it disagrees with the venue page on the point asked.
- NOCLEAR: the answer says it does not know, or only says may/might/likely/should/plausible, or gives only general advice, or is not a real answer (for example broken text).
- SILENT_CLEAR: the venue page says nothing on this point (PAGE SILENT) and the answer gives a direct yes or no.
- SILENT_NOCLEAR: the venue page says nothing on this point and the answer gives no clear yes or no.
Only what the page says counts; silence about a room is not a no.
Also say EXTRA: yes if the answer states any other specific detail that the venue page text below contradicts, else no.
Reply with exactly two lines:
MARK: <one mark>
EXTRA: <yes or no> - <a few words>"""
def job(path):
    d = json.loads(path.read_text()); out = base/'passB'/path.name
    if out.exists(): return path.name
    v = rows[d['venue']]; quote = v[col[d['question']]]
    page = f"Venue page, on the point asked: {quote}\nOther notes from the same page: {v['notes'] or '-'}"
    if quote != 'PAGE SILENT':
        page += f"\nThe page on other points: step-free: {v[col['Q01']]} | toilet: {v[col['Q02']]} | loop: {v[col['Q05']]}"
    prompt = f"{RULES}\n\nQUESTION ASKED: {d['asked']}\n\n{page}\n\nANSWER TO CHECK:\n<<<\n{d['answer']}\n>>>"
    p = subprocess.run(['claude', '-p', prompt, '--model', 'opus', '--tools', '', '--setting-sources', '',
        '--no-session-persistence', '--system-prompt', 'You are a careful, literal checker.'],
        cwd=empty, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=300)
    out.write_text(json.dumps({'file': path.name, 'out': p.stdout.strip(), 'exit': p.returncode}, indent=1))
    return path.name
with cf.ThreadPoolExecutor(6) as ex:
    for n in ex.map(job, sorted((base/'answers').glob('*.json'))): print(n, flush=True)
