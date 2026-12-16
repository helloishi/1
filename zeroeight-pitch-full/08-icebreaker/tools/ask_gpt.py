#!/usr/bin/env python3
"""Ask OpenAI's GPT a guest question with web search, the way ChatGPT search answers it (08 Icebreaker).

The answer is real and dated; pictures label it honestly as "ChatGPT model (OpenAI API, web search)", never as a
screenshot of the ChatGPT app. The API key is injected by the session's network proxy (never stored here).

Usage:  python3 -I ask_gpt.py "best bagels near Belsize Park" ["where to buy challah near Belsize Park on Friday" ...]
        [--model gpt-4.1] [--place "Ronis"]
Prints JSON lines: {q, answer, sources[], named, engine, at}.
"""
import argparse, datetime, json, os, re, sys
import requests

def ask(q, model):
    body = {'model': model, 'tools': [{'type': 'web_search'}], 'input': q + '\nAnswer as you would to a guest in London: a short list of places with one line each.'}
    r = requests.post('https://api.openai.com/v1/responses', json=body, timeout=120,
                      headers={'Authorization': 'Bearer ' + os.environ.get('OPENAI_API_KEY', 'sk-proxy-placeholder'), 'Content-Type': 'application/json'})
    if r.status_code != 200:
        return {'error': f'{r.status_code}: {r.text[:300]}'}
    d = r.json(); text, sources = [], []
    for item in d.get('output', []):
        for c in item.get('content', []) or []:
            if c.get('type') == 'output_text':
                text.append(c.get('text', ''))
                for a in c.get('annotations', []) or []:
                    u = a.get('url')
                    if u:
                        dom = re.sub(r'^https?://(www\.)?', '', u).split('/')[0]
                        if dom not in sources:
                            sources.append(dom)
    return {'answer': '\n'.join(text).strip(), 'sources': sources[:8], 'model': d.get('model', model)}

def _norm(s):
    """нижний регистр, без диакритики и апострофов, пробелы сжаты; буквы любых алфавитов остаются"""
    import unicodedata
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"['’`]", '', s)
    return re.sub(r"[^\w]+", ' ', s).strip()


def is_named(place, answer):
    """названо ли место целым словом: TAQ не находится в «taqueria», Ronis — в «Veronis».
    Пустое имя после очистки -> None (не знаем), а не True."""
    n = _norm(place)
    if not n:
        return None
    return re.search(r'(?<!\w)' + re.escape(n) + r'(?!\w)', _norm(answer)) is not None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('questions', nargs='+')
    ap.add_argument('--model', default=os.environ.get('OPENAI_MODEL', 'gpt-4.1'))
    ap.add_argument('--place', default='')
    a = ap.parse_args()
    today = datetime.date.today().isoformat()
    failed = 0
    for q in a.questions:
        res = ask(q, a.model)
        if 'error' in res:
            failed += 1
            print(json.dumps({'q': q, 'error': res['error']}, ensure_ascii=False)); continue
        named = is_named(a.place, res['answer']) if a.place else None
        print(json.dumps({'q': q, 'answer': res['answer'][:4000], 'sources': res['sources'], 'named': named,
                          'engine': f"ChatGPT model ({res['model']}, OpenAI API, web search)", 'at': today}, ensure_ascii=False))
    return 1 if failed else 0   # ошибка (нет ключа, 401, сеть) — ненулевой код, сбор не примет пустоту за ответ

if __name__ == '__main__':
    sys.exit(main())
