import json,math,re
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
S=100000;M=json.load(open('/tmp/w/geo/map0.json'))
def pr(lon,lat): return ((lon+180)/360*S,(.5-math.log(math.tan(math.pi/4+math.radians(lat)/2))/(2*math.pi))*S)
P={}
for k,v in M.items():
    q=[]
    for d in v:
        x,y=d[0],d[1];p=[(x,y)]
        for i in range(2,len(d),2): x+=d[i];y+=d[i+1];p.append((x,y))
        if len(p)>3: q.append(Polygon(p).buffer(0))
    P[k]=q
rows=[l.split('|') for l in open('/home/claude/game-night/tools/data/places.txt',encoding='utf8') if l[0]!='#']
bad=0;seen=set()
for r in rows:
    r=[x.strip() for x in r];assert len(r)==7,r;assert r[4] not in seen;seen.add(r[4])
    lat,lon=float(r[1]),float(r[2]);x,y=pr(lon,lat);km=S/360/(111.3)/1  # map units per km at equator
    k=r[3];d=min((q.distance(Point(x,y)) for q in P.get(k,[])),default=1e9)*math.cos(math.radians(lat))/(S/40075)
    if d>12: print('off by %.0f km'%d,r)
    if r[0]=='E' and not(-25<=lon<=42 and 34<=lat<=72): print('outside Europe view',r)
print(len(rows),sum(r[0]=='E' for r in rows))
