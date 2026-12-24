# Adds the indicators of tools/data/hilostats-more.txt to lib/hilo.json (the first sets stay as they are)
import json,sys;sys.path.insert(0,'/tmp/w')
from hl0 import load,c
G='/home/claude/game-night/'
sets=json.load(open(G+'lib/hilo.json',encoding='utf8'));LAND=[x[0] for x in sets[0]['land']];c2={k.upper():v['cca2'] for k,v in c.items()}
have=[l.split('|')[0] for l in open(G+'tools/data/hilostats-more.txt',encoding='utf8') if l[0]!='#'];sets=[s for s in sets if s['id'] not in have]
for l in open(G+'tools/data/hilostats-more.txt',encoding='utf8'):
    if l[0]=='#': continue
    f=l.rstrip('\n').split('|');assert len(f)==9,f
    v=load(f[0],2012,2019 if f[0]=='st_int_arvl' else 2026);d=int(f[8]);it=[];ys=[]
    for k,(x,y) in v.items():
        cc=c2[k.upper()]
        if cc not in LAND: continue
        x=round(x,d) if d else (round(x) if x<1000 else int(float('%.3g'%x)))
        if x>0: it.append([cc,x]);ys.append(y)
    assert len(it)>=45,(f[0],len(it));sets.append({'id':f[0],'icon':f[1],'q':f[2:5],'u':f[5:8],'d':d,'y':max(set(ys),key=ys.count),'land':it})
json.dump(sets,open(G+'lib/hilo.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print(len(sets))
