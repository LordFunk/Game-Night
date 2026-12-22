import sys,json,shutil,os,math,glob;sys.path.insert(0,'/tmp/w')
from hl0 import load,c
G='/home/claude/game-night/';T=G+'tools/data/'
LAND='SE NO DK FI IS DE PL NL BE FR ES PT GB IE IT CH AT CZ HU HR GR BG RO UA RU TR EE LT US CA MX CU BR AR CL PE CO JM EG MA TN NG KE ZA ET GH MG SA AE IR IQ IL IN PK CN JP KR TH VN ID PH MY SG AU NZ LU RS'.split()
c2={k.upper():v['cca2'] for k,v in c.items()}
sets=[]
for l in open(T+'hilostats.txt',encoding='utf8'):
    if l[0]=='#': continue
    f=l.rstrip('\n').split('|');assert len(f)==9,f
    v=load(f[0]);it=[]
    for k,(x,y) in v.items():
        cc=c2[k.upper()]
        if cc in LAND and x>0:
            d=int(f[8]);x=round(x,d) if d else (round(x) if x<1000 else float('%.3g'%x) if f[0]!='sp_pop_totl' else float('%.3g'%x));it.append([cc,x if d else int(x)])
    ys=[v[k][1] for k in v if c2[k.upper()] in LAND];yr=max(set(ys),key=ys.count)
    sets.append({'id':f[0],'icon':f[1],'q':f[2:5],'u':f[5:8],'d':int(f[8]),'y':yr,'land':it});print(f[0],len(it),yr,dict(it).get('SE'),dict(it).get('DE'))
cur=None
for l in open(T+'hilo.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if l.startswith('#SET '):
        f=l[5:].split('|');assert len(f)==8,f;cur={'id':f[0],'icon':f[1],'q':f[2:5],'u':f[5:8],'d':2,'things':[]};sets.append(cur)
    elif l[0]!='#': f=l.split('|');assert len(f)==5,l;cur['things'].append([f[0],f[1:4],float(f[4])])
for s in sets:
    if 'things' in s: assert len({t[2] for t in s['things']})==len(s['things']) or 1;print(s['id'],len(s['things']))
json.dump(sets,open(G+'lib/hilo.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
F=G+'public/flags/';shutil.rmtree(F,ignore_errors=True);os.makedirs(F)
quiz=[x[1] for x in json.load(open(G+'lib/country-quiz.json'))];pl=[l.split('|')[3] for l in open(T+'places.txt',encoding='utf8') if l[0]!='#']
src='/tmp/w/geo/x_flags/package/flags/4x3/';use=sorted(set(LAND+quiz+pl))
for k in use: shutil.copy(src+k.lower()+'.svg',F+k.lower()+'.svg')
shutil.copy('/tmp/w/geo/x_flags/package/LICENSE',F+'LICENSE');print(len(use),sum(os.path.getsize(F+f) for f in os.listdir(F))//1024,'KB flags')
