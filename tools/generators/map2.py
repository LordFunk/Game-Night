import json,glob,random,math,os,shutil
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
G='/home/claude/game-night/'
exec(open('/tmp/w/places.py').read().split("rows=")[0])

# tiny countries: finer shapes from the 1:10m file
import glob as _g
T10=json.load(open(_g.glob('/tmp/w/geo/x_world-atlas*/package/countries-10m.json')[0]));wc10={x['ccn3']:x['cca2'] for x in json.load(open(_g.glob('/tmp/w/geo/x_world-countries*/package/countries.json')[0])) if x['ccn3']}
_sx,_sy=T10['transform']['scale'];_tx,_ty=T10['transform']['translate'];A10=[]
for a in T10['arcs']:
    x=y=0;p=[]
    for dx,dy in a: x+=dx;y+=dy;p.append((x*_sx+_tx,y*_sy+_ty))
    A10.append(p)
for g in T10['objects']['countries']['geometries']:
    c=wc10.get(g.get('id'))
    if c not in ('AD','LI','SM','SG','BH','BS','TT','MT'): continue
    out=[]
    for poly in ([g['arcs']] if g['type']=='Polygon' else g['arcs']):
        r=[]
        for i in poly[0]:
            a=A10[i] if i>=0 else A10[~i][::-1];r+=a[1:] if r else a
        q=[pr(*z) for z in r];pg=Polygon(q).simplify(1.2)
        if pg.area<12: continue
        pts=[(round(x),round(y)) for x,y in pg.exterior.coords];d=[pts[0][0],pts[0][1]]
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]): d+=[x1-x0,y1-y0]
        out.append((pg.area,d))
    out.sort(key=lambda t:-t[0]);M[c]=[d for _,d in out[:12]];P[c]=[]
    for d in M[c]:
        x,y=d[0],d[1];p=[(x,y)]
        for i in range(2,len(d),2): x+=d[i];y+=d[i+1];p.append((x,y))
        P[c].append(Polygon(p).buffer(0))
    print(c,len(M[c]),sum(len(d)//2 for d in M[c]))
wc={x['cca2']:x for x in json.load(open(glob.glob('/tmp/w/geo/x_world-countries*/package/countries.json')[0]))};c3={x['cca3']:k for k,x in wc.items()};c3['UNK']='XK'
QUIZ='SE NO DK FI IS EE LV LT DE PL NL BE LU FR ES PT GB IE IT CH AT CZ SK HU SI HR BA RS ME AL MK GR BG RO MD UA BY RU TR GE AM AZ CY US CA MX CU JM HT DO GT HN NI CR PA CO VE GY SR EC PE BO BR PY UY AR CL EG LY TN DZ MA MR ML NE TD SD ET SO KE TZ UG RW CD AO ZM ZW BW NA ZA MZ MG GH NG CM SN CI SA YE OM AE QA IQ IR SY JO LB IL KZ UZ TM AF PK IN NP BD LK MM TH LA VN KH MY ID PH CN MN KP KR JP TW AU NZ PG BI BJ BF BT CF CG ER GA GN GM GW GQ KG XK KW LR LS MW SL SV SS SZ TG TJ TL TT BN BZ DJ AD LI MC SM VA MT SG BH BS PS'.split()
QUIZ=[c for c in QUIZ if P.get(c) and max(q.area for q in P[c])>0 or print('no shape',c)]
codes=sorted(M);rnd=random.Random(99);rnd.shuffle(codes);idx={c:i for i,c in enumerate(codes)}
EXTRA={'US':'contig'}
info={}
for c in QUIZ:
    ps=sorted(P[c],key=lambda p:-p.area);m=ps[0];x0,y0,x1,y1=m.bounds;D=max(x1-x0,y1-y0);keep=[m]
    for q in ps[1:]:
        d=m.distance(q)
        if c=='US': ok=q.bounds[0]>14000 and q.bounds[1]>30000 and q.bounds[3]>34000 and d<2000
        elif c=='RU': ok=q.bounds[0]>65000 or q.area>m.area*.003
        elif c in('MT','BS','SG','BH','TT'): ok=d<D*.9
        elif c in('ID','PH','JP','NZ','GB','MY','GR','PG','GL','CL','CA','AU','DK','IT','EC','TR'): ok=d<(D*.9 if c in('ID','PH','MY','JP','NZ') else D*.35) and not(c=='EC' and d>5000)
        else: ok=d<D*.35
        if ok: keep.append(q)
    big=[q for q in keep if q.area>m.area*.004] ;u=unary_union(big);b=[round(v) for v in u.bounds]
    main=unary_union(keep);nb=[c3[z] for z in wc[c]['borders'] if z in c3 and c3[z] in idx and c3[z] in P]
    if c=='ES': nb=[n for n in nb if n!='MA']
    if c=='FR': nb=[n for n in nb if n not in('BR','SR')]
    if c=='UA' or c=='RU': pass
    # which rings of the country belong to the drawn part
    rings=[]
    for i,d in enumerate(M[c]):
        x,y=d[0],d[1];pt=[(x,y)]
        for k in range(2,len(d),2): x+=d[k];y+=d[k+1];pt.append((x,y))
        if len(pt)>3 and any(q.intersects(Polygon(pt).buffer(0).representative_point().buffer(2)) for q in keep): rings.append(i)
    nb.sort(key=lambda n:sum(q.area for q in P[n]))
    info[c]={'b':b,'r':rings,'n':[idx[n] for n in nb],'nn':nb}
cx={}   # label point of every country: middle of the largest part
for c in codes:
    m=max(P[c],key=lambda q:q.area) if P[c] else None
    if m:
        try:
            from shapely.ops import polylabel;pt=polylabel(m,max(5,math.sqrt(m.area)/40))
        except Exception: pt=m.representative_point()
        cx[c]=[round(pt.x),round(pt.y)]
json.dump({'size':S,'c':[[c,cx.get(c,[0,0]),M[c]] for c in codes],'q':{idx[c]:[v['b'],v['r'],v['n']] for c,v in info.items()}},open(G+'public/map.json','w'),separators=(',',':'))
json.dump([[idx[c],c] for c in QUIZ],open(G+'lib/country-quiz.json','w'))
print(len(QUIZ),os.path.getsize(G+'public/map.json'))
import cairocffi as C
S2=150;W=14;s=C.ImageSurface(C.FORMAT_RGB24,S2*W,S2*((len(QUIZ)+W-1)//W));g=C.Context(s);g.set_source_rgb(.08,.1,.18);g.paint()
for i,c in enumerate(QUIZ):
    X,Y=i%W*S2,i//W*S2;b=info[c]['b'];k=min(126/(b[2]-b[0]),126/(b[3]-b[1]));ox=X+75-(b[0]+b[2])/2*k;oy=Y+80-(b[1]+b[3])/2*k
    g.save();g.rectangle(X,Y,S2-2,S2-2);g.clip()
    def draw(code,rs,col):
        g.set_source_rgb(*col)
        for j in rs:
            d=M[code][j];x,y=d[0],d[1];g.move_to(x*k+ox,y*k+oy)
            for q in range(2,len(d),2): x+=d[q];y+=d[q+1];g.line_to(x*k+ox,y*k+oy)
            g.close_path()
        g.set_fill_rule(1);g.fill()
    for n in info[c]['nn']: draw(n,range(len(M[n])),(.25,.3,.42))
    draw(c,info[c]['r'],(1,.8,.3));g.set_source_rgb(1,1,1);g.set_font_size(13);g.move_to(X+4,Y+14);g.show_text(c+' '+str(len(info[c]['nn'])));g.restore()
s.write_to_png('/tmp/w/cq.png')
