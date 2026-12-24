import json,sys,random
D='/home/claude/goberoi/sketch_face/quickdraw_images/';G='/home/claude/game-night/';T=G+'tools/data/'
W={}
for l in open(T+'doodlewords.txt',encoding='utf8').read().strip().split('\n'): k,*t=l.split('|');assert len(t)==3 and k not in W,l;W[k]=t
R=[l.split('|') for l in open(T+'doodles.txt',encoding='utf8').read().strip().split('\n') if l[0]!='#']
for r in R: assert len(r)==6 and r[0] not in W,r;W[r[0]]=r[2:5]
used=set();items=[];dr={}
rnd=random.Random(5);ids=list(range(100,999));rnd.shuffle(ids)
for w,ch,en,de,sv,wr in R:
    wr=wr.split(',');used|=set(wr);t=[W[w]]+[W[x] for x in wr]
    for g in range(3): assert len({x[g] for x in t})==5,(w,[x[g] for x in t])
    L=[json.loads(l) for l in open(D+w+'.ndjson')];d=[]
    for c in ch.split(','):
        o=L[int(c)];(o['word']==w or print('WORD',w,o['word']))
        st=[[list(p) for p in zip(*s[:2])] for s in o['drawing']]
        xs=[p[0] for s in st for p in s];ys=[p[1] for s in st for p in s];mx,my=(256-max(xs)-min(xs))//2,(256-max(ys)-min(ys))//2   # centred
        i=ids.pop();dr[i]=[o['countrycode'],[[v for p in s for v in (p[0]+mx,p[1]+my)] for s in st]];d.append(i)
    items.append({'a':W[w],'d':d,'wrong':[W[x] for x in wr]})
print('unused words',set(W)-used-{r[0] for r in R});print(len(items),len(dr),sorted({v[0] for v in dr.values()}))
open(G+'lib/doodle-quiz.json','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in items)+'\n]\n')
open(G+'public/doodles.json','w').write('{\n'+',\n'.join(f'"{k}":'+json.dumps(v,separators=(',',':')) for k,v in sorted(dr.items()))+'\n}\n')
import cairocffi as C
S=150;c0=20;s=C.ImageSurface(C.FORMAT_RGB24,c0*S//1,S*((len(dr)+c0-1)//c0));c=C.Context(s);c.set_source_rgb(1,1,1);c.paint();n=0
for it in items:
    for i in it['d']:
        X,Y=n%c0*S,n//c0*S;n+=1
        c.set_source_rgb(.1,.1,.2);c.set_line_width(2.6);c.set_line_cap(1);c.set_line_join(1)
        for q in dr[i][1]:
            for k in range(0,len(q),2): (c.line_to if k else c.move_to)(X+15+q[k]*.45,Y+22+q[k+1]*.45)
            c.stroke()
        c.set_source_rgb(.8,0,0);c.set_font_size(14);c.move_to(X+3,Y+14);c.show_text(it['a'][0])
s.write_to_png('/tmp/w/doo.png')
