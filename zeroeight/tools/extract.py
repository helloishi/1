# -*- coding: utf-8 -*-
import re,io,json,os
SRC='/home/user/1/zeroeight/questions.html'
OUT='/home/user/1/zeroeight/data'
h=io.open(SRC,encoding='utf-8').read()
d=json.loads(re.search(r'<script id="payload" type="application/json">(.*?)</script>',h,re.S).group(1))
def count(node):
    n=0
    if isinstance(node,dict):
        if 'en' in node and 'ru' in node: return 1
        for v in node.values(): n+=count(v)
    elif isinstance(node,list):
        for v in node: n+=count(v)
    return n
summary=[]
for k in sorted(d, key=lambda s:(not s.startswith('part'), s)):
    path=os.path.join(OUT,k+'.json')
    with io.open(path,'w',encoding='utf-8') as f:
        json.dump(d[k],f,ensure_ascii=False,indent=1,sort_keys=False)
        f.write('\n')
    summary.append((k,count(d[k]),os.path.getsize(path)))
for s in summary: print(f'{s[0]:14} вопросов {s[1]:5}  {s[2]//1024:5} KB')
print('итого вопросов:',sum(s[1] for s in summary))
