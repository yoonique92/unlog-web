from kiwipiepy import Kiwi
import collections,json
k=Kiwi()
rows=json.load(open('dec22.json'))
for r in rows:
 if not r['valid']: continue
 d=r['result']
 fields=[d['title'],*d['hashtags'],*d['paragraphs']] if 'title' in d else [v for v in d.values() if isinstance(v,str)]+d['months']
 r['nouns']=collections.Counter(t.form for s in fields if s for t in k.tokenize(s) if t.tag in ('NNG','NNP'))
json.dump(rows,open('dec22.json','w'))
