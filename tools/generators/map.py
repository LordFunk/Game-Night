import json,glob,math
from shapely.geometry import Polygon,MultiPolygon,Point
from shapely.ops import unary_union
G='/home/claude/game-night/'
T=json.load(open(glob.glob('/tmp/w/geo/x_world-atlas*/package/countries-50m.json')[0]));wc=json.load(open(glob.glob('/tmp/w/geo/x_world-countries*/package/countries.json')[0]))
n2={x['ccn3']:x['cca2'] for x in wc if x['ccn3']};nm={x['name']['common']:x['cca2'] for x in wc}
sx,sy=T['transform']['scale'];tx,ty=T['transform']['translate'];S=100000
def proj(lon,lat):
    lat=max(-84,min(84,lat));return ((lon+180)/360*S,(.5-math.log(math.tan(math.pi/4+math.radians(lat)/2))/(2*math.pi))*S)
arcs=[]
for a in T['arcs']:
    x=y=0;p=[]
    for dx,dy in a: x+=dx;y+=dy;p.append((round(x*sx+tx,6),round(y*sy+ty,6)))
    arcs.append(p)
def dp(p,eps):   # Douglas-Peucker on the projected arc: shared borders stay identical
    if len(p)<3: return p
    keep=[False]*len(p);keep[0]=keep[-1]=True;st=[(0,len(p)-1)]
    q=[proj(*c) for c in p]
    while st:
        i,j=st.pop();(x1,y1),(x2,y2)=q[i],q[j];d=math.hypot(x2-x1,y2-y1);m=-1;b=0
        for k in range(i+1,j):
            e=abs((x2-x1)*(y1-q[k][1])-(x1-q[k][0])*(y2-y1))/d if d else math.hypot(q[k][0]-x1,q[k][1]-y1)
            if e>b: b=e;m=k
        if b>eps: keep[m]=True;st+=[(i,m),(m,j)]
    return [c for c,k in zip(p,keep) if k]
arcs=[dp(a,6) for a in arcs]
def ring(r):
    o=[]
    for i in r:
        a=arcs[i] if i>=0 else arcs[~i][::-1];o+=a[1:] if o else a
    return o
def unwrap(r):   # rings over the date line continue to the right of 180 degrees
    o=[r[0]];off=0
    for a,b in zip(r,r[1:]):
        if b[0]-a[0]>180: off-=360
        elif b[0]-a[0]<-180: off+=360
        o.append((b[0]+off,b[1]))
    m=sum(x for x,_ in o)/len(o)
    if m<-169: o=[(x+360,y) for x,y in o]
    return o
C={};unk=[]
for g in T['objects']['countries']['geometries']:
    name=g['properties']['name'];code=n2.get(g.get('id')) or nm.get(name) or {'Kosovo':'XK','N. Cyprus':'CY','Somaliland':'SO','Siachen Glacier':'IN','Indian Ocean Ter.':'IO','Ashmore and Cartier Is.':'AU'}.get(name)
    if not code: unk.append(name);continue
    ps=[]
    for p in ([g['arcs']] if g['type']=='Polygon' else g['arcs']):
        rs=[ring(r) for r in p];rs=[r for r in rs if len(r)>=4]
        rs=[unwrap(r) for r in rs]
        if rs:
            q=Polygon(rs[0],rs[1:]);ps.append(q if q.is_valid else q.buffer(0))
    C.setdefault(code,[]).extend(ps)
print('unknown',unk,len(C))
# Crimea: recognised as part of Ukraine
cr=[p for p in C['RU'] if p.contains(Point(34.3,45.2))];print('crimea in RU',len(cr),[round(p.area,2) for p in cr])
C['RU']=[p for p in C['RU'] if p not in cr];C['UA']+=cr
for k in ('UA','CY','SO'):
    u=unary_union([p.buffer(.012) for p in C[k]]).buffer(-.012);C[k]=[Polygon(q.exterior) if k!='ZA' else q for q in (u.geoms if hasattr(u,'geoms') else [u])]
flat=lambda p:[x for q in p for x in (q.geoms if hasattr(q,'geoms') else [q])]
out=[];bb={}
for k,ps in sorted(C.items()):
    rs=[]
    for p in sorted(flat(ps),key=lambda p:-p.area):
        if p.is_empty: continue
        for r in [p.exterior,*p.interiors]:
            q=[tuple(round(v) for v in proj(*c)) for c in r.coords];z=[q[0]]
            for c in q[1:]:
                if c!=z[-1]: z.append(c)
            if len(z)<4: continue
            d=[z[0][0],z[0][1]]
            for a,b in zip(z,z[1:-1]): d+=[b[0]-a[0],b[1]-a[1]]
            rs.append(d)
    out.append((k,rs))
json.dump({k:v for k,v in out},open('/tmp/w/geo/map0.json','w'),separators=(',',':'))
print(len(out),sum(len(r)//2 for _,v in out for r in v),'points');import os;print(os.path.getsize('/tmp/w/geo/map0.json'))
