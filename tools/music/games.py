# Composes the relaxed music of the games: one piece of about 2 minutes per game, always in the style of the game.
# python3 games.py [id ...]   needs make2.py / relaxed.py next to it (S, chord, render, V, near, mel, sw)
import random,sys
exec(open(__file__.rsplit('/',1)[0]+'/relaxed.py').read().rsplit("if __name__",1)[0])
MAJ=[0,2,4,5,7,9,11];MIN=[0,2,3,5,7,8,10];HARM=[0,2,3,5,7,8,11];DOR=[0,2,3,5,7,9,10];MIX=[0,2,4,5,7,9,10];PENTA=[0,2,4,7,9];MPENT=[0,3,5,7,10];BLUES=[0,3,5,6,7,10]
def tones(r,k): return {(r+x)%12 for x in ({'M':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'m7':[0,3,7,10],'M7':[0,4,7,11],'69':[0,4,7,9],'h':[0,3,6,10],'d':[0,3,6]}[k])}
def tune8(rnd,prog,key,scale,beats,lo,hi,rhythms,start=None):
    """Eight bars of melody: a small idea, its answer, the idea again on the new chords, an ending. Long and strong notes sit on the chord."""
    sc=[p for p in range(lo,hi+1) if (p-key)%12 in scale]; out=[]; a,bb=rnd.sample(rhythms,2) if len(rhythms)>1 else (rhythms[0],)*2; end=[(0,beats*.75)]
    steps={id(a):[rnd.choice([-2,-1,-1,1,1,2]) for _ in a],id(bb):[rnd.choice([-2,-1,1,1,-1]) for _ in bb]}
    cur=start or sc[len(sc)//2]
    for b in range(8):
        rh=end if b in(3,7) else (a if b%2==0 else bb); r,k=prog[b]; T=tones(r,k); st=steps.get(id(rh),[0]*len(rh))
        for i,(at,l) in enumerate(rh):
            idx=min(range(len(sc)),key=lambda j:abs(sc[j]-cur)); idx=max(0,min(len(sc)-1,idx+st[i])); p=sc[idx]
            if at%1==0 and (l>=1 or at in(0,beats/2)) or i==len(rh)-1:
                c=[x for x in range(lo,hi+1) if x%12 in T]; p=min(c,key=lambda x:(abs(x-p),x==cur))
            if p>hi-3: st=[-abs(x) for x in st]
            if p<lo+3: st=[abs(x) for x in st]
            out.append((b*beats+at,l,p)); cur=p
        if b==3 and beats==4 and rnd.random()<.7: out.append((b*beats+3.5,.5,min(sc,key=lambda x:abs(x-cur-1))))
    if b==7:
        a0,l0,p0=out[-1]; root=[x for x in range(lo,hi+1) if x%12 in tones(*prog[7])]; out[-1]=(a0,l0,min(root,key=lambda x:abs(x-p0)))
    return out
R4=[[(0,1.5),(1.5,.5),(2,2)],[(0,1),(1,.5),(1.5,1.5),(3,1)],[(.5,.5),(1,.5),(1.5,.5),(2,2)],[(0,.5),(.5,.5),(1,1),(2,1),(3,1)],[(0,.5),(.5,1),(1.5,.5),(2,1.5)],[(0,2),(2,.5),(2.5,.5),(3,1)]]
CALM=[[(0,2),(2,2)],[(0,3),(3,1)],[(1,1),(2,2)],[(0,1.5),(1.5,2.5)]]
R3=[[(0,2),(2,1)],[(0,1),(1,1),(2,1)],[(0,1.5),(1.5,.5),(2,1)],[(0,.5),(.5,.5),(1,1),(2,1)],[(0,3)]]
RAG=[[(0,.5),(.5,1),(1.5,.5),(2,.5),(2.5,1),(3.5,.5)],[(0,.5),(.5,.5),(1,.5),(1.5,1),(2.5,.5),(3,1)],[(0,.75),(.75,.75),(1.5,.5),(2,1),(3,.5),(3.5,.5)]]
P=lambda key,*cs:[(key+o,k) for o,k in cs]
class Style:
    """progs: name -> 8 chords; leads: channels that may play the tune; comp(Q,t,b,r,k,nx,full): what accompanies"""
    def __init__(s,bpm,beats,key,scale,insts,progs,leads,comp,rhythms,rng=(67,86),swing=False,hand=None,form='AABACABD',room=.5,vel=84): s.__dict__.update(locals()); del s.__dict__['s']
def build(name,st):
    s=S(st.bpm);s.bpm=st.bpm;Q=lambda *a:s.n(*a); rnd=random.Random(name)
    for ch,(p,v,pan,rev) in st.insts.items(): s.prog(ch,p,v,pan,rev)
    n=max(5,round(122*st.bpm/60/st.beats/8)); form=(st.form*2)[:n]; tunes={}; bar=0
    for i,sec in enumerate(form):
        pr=st.progs.get(sec) or st.progs['B' if sec in'CD' else 'A']; nxt=st.progs.get(form[(i+1)%n]) or st.progs['A']; t0=bar*st.beats
        full=.75 if i==0 else .6 if sec=='C' else 1
        for b,(r,k) in enumerate(pr): st.comp(Q,t0+b*st.beats,b,r,k,(pr+[nxt[0]])[b+1][0],full)
        if sec not in tunes: tunes[sec]=st.hand[sec] if st.hand and sec in st.hand else tune8(rnd,pr,st.key,st.scale,st.beats,*st.rng,st.rhythms)
        t=tunes[sec]; ld=st.leads[0] if i==0 else st.leads[(i if sec!='A' else i//2)%len(st.leads)]
        ch,tr=ld if isinstance(ld,tuple) else (ld,0)
        if form[:i].count(sec):                                       # the tune comes back: a few notes are played differently
            sc=[p for p in range(30,110) if (p-st.key)%12 in st.scale]; v=[]
            for a,l,p in t:
                if l>=1.5 and rnd.random()<.4:
                    q=min(sc,key=lambda x:(abs(x-p-2),x)); v+=[(a,l-1,p),(a+l-1,.5,q),(a+l-.5,.5,p)]
                else: v.append((a,l,p))
            t=v
        mel(Q,ch,[(a+t0,l,p) for a,l,p in t],st.vel,st.swing,tr)
        if i%3==2 and len(st.leads)>1:                                # a second voice below, a third or a sixth
            c2,_=st.leads[(i+1)%len(st.leads)] if isinstance(st.leads[(i+1)%len(st.leads)],tuple) else (st.leads[(i+1)%len(st.leads)],0); sc=[p for p in range(30,110) if (p-st.key)%12 in st.scale]
            mel(Q,c2,[(a+t0,l,sc[max(0,min(range(len(sc)),key=lambda j:abs(sc[j]-p))-2)]) for a,l,p in t if l>=1],st.vel-22,st.swing,tr)
        bar+=8
    return s,bar*st.beats
# ---- accompaniments ----
def comp7(r,k,lo=57): return near([r+x for x in V.get(k,V['M'])],lo)
def jazz(ride=51,brush=True,comps=((0,.9),(2.5,.3))):
    def f(Q,t,b,r,k,nx,full):
        third=3 if k in('m7','m','h') else 4
        w=r-12 if r-12>=33 else r
        for q,p in enumerate([w,w+third,w+7,nx-(12 if nx-12>=33 else 0)+(1 if nx<r else -1)]): Q(1,p,t+q,.9,94)
        for a,l in((1.5,.3),(3,.5)) if b%2 else comps: [Q(2,p,t+sw(a),l,60*full+4) for p in comp7(r,k)]
        for q in range(4): Q(9,ride,t+q,.3,68)
        for q in(1,3): Q(9,ride,t+q+.64,.2,50);Q(9,44,t+q,.1,62);Q(9,38,t+q,.2,44 if brush else 60)
    return f
def bossa(Q,t,b,r,k,nx,full):
    low=r-12 if r>45 else r
    for a,p in((0,low),(1.5,low+7),(2,low+7),(3.5,low)): Q(1,p,t+a,.5 if a in(1.5,3.5) else 1.2,90)
    for a in([0,1,2.5,3.5] if b%2==0 else [.5,1.5,2.5,3]): [Q(0,p,t+a,.4,68) for p in comp7(r,k)]
    for q in range(8): Q(9,70,t+q*.5,.1,58 if q%2 else 42)
    for a in([0,1.5,3] if b%2==0 else [1,2.5]): Q(9,37,t+a,.1,60)
    if b%2 and full>.7: [Q(3,comp7(r,k)[q%4]+12,t+2+q*.5,.4,64) for q in range(4)]
    [Q(4,p,t,3.9,52) for p in comp7(r,k)[:3]]
def waltz(bass=1,chords=2,arp=None,pad=None,perc=False):
    def f(Q,t,b,r,k,nx,full):
        c=near(chord(r,k if k in'mMd' else '7' if k=='7' else 'm' if k[0]=='m' else 'M')[:3],58);Q(bass,(r-12 if r>45 else r) if b%2==0 else (r-5 if r>45 else r+7),t,.9,88)
        if chords is not None:
            for q in(1,2): [Q(chords,p,t+q,.5,60*full+6) for p in c]
        if arp is not None:
            for q,i in enumerate([0,1,2,1,2,1]): Q(arp,c[i]+12,t+q*.5,.6,66 if q else 76)
        if pad is not None: [Q(pad,p,t,2.9,50*full) for p in c]
        if perc: Q(9,37,t+1,.1,44);Q(9,37,t+2,.1,38)
    return f
def tiptoe(Q,t,b,r,k,nx,full):
    third=4 if k in('7','M') else 3
    for a,p in((0,r-12),(1,r-5),(1.5,r-6),(2,r-7),(3,r-12+third)): Q(1,p,t+sw(a),.45,100 if a==0 else 82)
    for a in(.5,2.5): [Q(0,p,t+sw(a),.2,76) for p in(r+12,r+12+third,r+19)]
    for q in range(4): Q(9,44 if q%2 else 42,t+q,.1,54)
    for q in(1,3): Q(9,37,t+q,.1,62)
    if b%4==3: Q(3,r+24+third,t+2,2,66);Q(3,r+30,t+2.64,1.6,58)
def strum(chan=0,shaker=70,clap=39,mar=4,swing=True):
    z=sw if swing else (lambda x:x)
    def f(Q,t,b,r,k,nx,full):
        c=near(chord(r,k)[:3],64);low=r-12 if r>45 else r;Q(1,low,t,.9,88);Q(1,low+7 if low<43 else low-5,t+2,.9,78)
        for a in(0,1,1.5,2.5,3,3.5): [Q(chan,p,t+z(a),.35,(76 if a%1==0 else 60)*(.8+.2*full)) for p in c]
        for q in(1,3): Q(9,clap,t+q,.1,48)
        for q in range(8): Q(9,shaker,t+z(q*.5),.1,46 if q%2 else 34)
        if mar is not None and full>=1: [Q(mar,c[int(q)%3]+12,t+z(q),.3,68) for q in(0,1.5,3)]
    return f
def oom(tuba=1,off=0,snare=True,bj=None):
    def f(Q,t,b,r,k,nx,full):
        c=near(chord(r,k if k in'mMd7' else 'M')[:3],60);low=r-12 if r>45 else r
        Q(tuba,low,t,.7,96);Q(tuba,low+7 if low<41 else low-5,t+2,.7,86)
        for a in(1,3): [Q(off,p,t+a,.3,72*full+4) for p in c]
        if bj is not None: [Q(bj,c[[0,1,2,1,2,0,1,2][q]]+12,t+q*.5,.3,64 if q%2 else 76) for q in range(8)]
        if snare: Q(9,36,t,.1,54);Q(9,36,t+2,.1,50);[Q(9,38,t+a,.1,44) for a in(1,3)];[Q(9,42,t+a+.5,.1,36) for a in range(4)]
    return f
def dream(pad=4,arp=0,bass=1,beat=False):
    def f(Q,t,b,r,k,nx,full):
        v=comp7(r,k,60);low=r-12 if r>45 else r;Q(bass,low,t,3.6,78)
        for q,i in enumerate([0,2,1,3,2,1,3,2]): Q(arp,v[i]+12,t+q*.5,1.2,62 if q else 74)
        [Q(pad,p,t,3.95,52*full+4) for p in v[:3]]
        if beat: Q(9,37,t+2,.1,36);[Q(9,70,t+q,.1,34) for q in range(4)]
    return f
def funk(Q,t,b,r,k,nx,full):
    low=r-12 if r>45 else r
    for a,p,l in((0,low,.6),(.75,low,.2),(1.5,low+10,.3),(2,low+12,.3),(2.75,low+7,.2),(3.25,low+10,.3)): Q(1,p,t+a,l,96 if a==0 else 82)
    for a in(.5,1.25,2.5,3.5): [Q(0,p,t+a,.18,70*full+6) for p in comp7(r,k)[:3]]
    for a in(0,1.75,2.5): Q(9,36,t+a,.1,80)
    for a in(1,3): Q(9,38,t+a,.1,66)
    for q in range(8): Q(9,42,t+q*.5,.1,54 if q%2 else 40)
def jungle(Q,t,b,r,k,nx,full):
    low=r-12 if r>45 else r;c=near(chord(r,k)[:3],64)
    for a in(0,1.5,3): Q(1,low if a<3 else low+7,t+a,.6,92)
    for q,i in enumerate([0,1,2,0,2,1,2,1]): Q(0,c[i]+(12 if q==4 else 0),t+q*.5,.4,70 if q%2 else 82)
    for a,n,v in((0,64,74),(.5,62,50),(1,63,66),(1.75,62,48),(2.5,64,62),(3,63,66),(3.5,62,52)): Q(9,n,t+a,.1,v*(.75+.25*full))
    for q in(1,3): Q(9,75,t+q,.1,44)
def spain(Q,t,b,r,k,nx,full):
    low=r-12 if r>47 else r;c=near(chord(r,k)[:3],60);Q(1,low,t,1.4,90);Q(1,low+7 if low<43 else low-5,t+2,1.2,80)
    for a in(0,.5,1.5,2,3,3.5): [Q(0,p,t+a,.3,78 if a in(0,2) else 58) for p in c]
    for a in(0,1,1.5,2,3): Q(9,85,t+a,.1,56)
    for a in(1,3): Q(9,39,t+a,.1,52*full)
    if b%4==3: [Q(9,85,t+3+q*.25,.1,54) for q in range(4)]
def ska(Q,t,b,r,k,nx,full):
    low=r-12 if r>45 else r;c=near(chord(r,k)[:3],62);th=3 if k[0]=='m' else 4
    for q,p in enumerate([low,low+th,low+7,low+9 if th==4 else low+10]): Q(1,p,t+q,.8,94)
    for q in range(4): [Q(0,p,t+q+.5,.22,72*full+4) for p in c];Q(9,42,t+q+.5,.1,58)
    Q(9,36,t+2,.1,76);Q(9,38,t+2,.1,58);Q(9,36,t,.1,54)
    if b%4==3: [Q(9,38,t+3+q*.25,.1,44+q*8) for q in range(4)]
def pluck(Q,t,b,r,k,nx,full):   # pizzicato and marimba, light and curious
    low=r-12 if r>45 else r;c=near(chord(r,k)[:3],62);Q(1,low,t,.5,90);Q(1,low+7 if low<43 else low-5,t+2,.5,80)
    for a in(1,1.5,3): [Q(0,p,t+a,.25,66*full+6) for p in c[1:]]
    for q,i in enumerate([0,2,1,2]): Q(2,c[i]+12,t+q+.5,.3,56)
    for q in range(4): Q(9,75 if q%2 else 76,t+q,.1,38)
def zen(Q,t,b,r,k,nx,full):
    low=r-12 if r>45 else r;Q(1,low,t,3,76)
    for a,i in((0,0),(1,1),(1.5,2),(2.5,1),(3,3)): Q(0,near([r,r+7,r+12,r+14],60)[i],t+a,1.2,72)
    [Q(4,p,t,3.95,42*full+6) for p in(r+12,r+19)]
    if b%2==0: Q(9,76,t,.1,46);Q(9,77,t+2.5,.1,36)
# ---- the games ----
def shift(notes,a,b,by=0): return [(x-a+by,l,n) for x,l,n in notes if a<=x<b]
GK=[(0,1.5,69),(1.5,.5,72),(2,1.5,76),(3.5,2,74),(6,.5,72),(6.5,1.5,69),(8,1.5,70),(9.5,.5,74),(10,1.5,77),(11.5,1,76),(13,.5,74),(13.5,2,70),(16,1.5,72),(17.5,.5,76),(18,1.5,79),(19.5,2,78),(22,.5,76),(22.5,1.5,72),(24,1,74),(25,.5,70),(25.5,1.5,67),(28,.5,64),(28.5,.5,67),(29,.5,70),(29.5,2,74)]
MAP=[(0,1.5,78),(1.5,.5,76),(2,2,73),(4,1.5,76),(5.5,.5,74),(6,2,71),(8,1.5,74),(9.5,.5,76),(10,1,79),(11,1,78),(12,3,76),(16,1.5,81),(17.5,.5,80),(18,2,76),(20,1.5,79),(21.5,.5,78),(22,2,75),(24,1,76),(25,1,74),(26,1,71),(27,1,74),(28,3,73)]
OLD=[(0,1,79),(1,.5,83),(1.5,.5,81),(2,1,79),(3,2,78),(5,1,74),(6,1,76),(7,.5,79),(7.5,.5,78),(8,1,76),(9,2,74),(11,1,71),(12,1,72),(13,.5,76),(13.5,.5,74),(14,1,72),(15,1,71),(16,1,74),(17,1,79),(18,1,81),(19,.5,79),(19.5,.5,78),(20,1,76),(21,3,74)]
LIE=[(0,.4,57),(.5,.4,60),(1,.4,63),(1.5,1.2,64),(3,.5,60),(4,.4,57),(4.5,.4,60),(5,.4,63),(5.5,2,62),(8,.4,62),(8.5,.4,65),(9,.4,68),(9.5,1.2,69),(11,.5,65),(12,.4,64),(12.5,.4,63),(13,.4,60),(13.5,2,57),(16,1,60),(17,.5,57),(17.5,1.5,53),(20,1,59),(21,.5,56),(21.5,1.5,52),(24,.4,64),(24.5,.4,63),(25,.4,60),(25.5,1.5,57),(28,.5,62),(28.5,.5,59),(29,2,56)]
CIN=[(0,2,76),(2,1,79),(3,3,83),(6,2,81),(8,1,77),(9,3,79),(12,2,76),(14,1,72),(15,3,69),(18,1,74),(19,1,77),(20,1,81),(21,3,79)]
DRW=[(0,.5,79),(.5,.5,76),(1,1,72),(2,.5,76),(2.5,1,79),(4,.5,81),(4.5,.5,79),(5,1.5,74),(8,.5,76),(8.5,.5,72),(9,1,69),(10,.5,72),(10.5,1,76),(12,.5,77),(12.5,.5,76),(13,1.5,72),(16,.5,79),(16.5,.5,76),(17,1,72),(18,.5,76),(18.5,1,84),(20,.5,83),(20.5,.5,81),(21,1.5,79),(24,.5,81),(24.5,.5,79),(25,.5,77),(25.5,1,74),(28,2,72)]
JZ={0:(11,96,52,60),1:(32,112,64,25),2:(26,70,84,45),3:(59,72,40,60),4:(66,74,70,55),9:(40,92,64,35)}
def J(key,mood=0):
    return {'A':P(key,(0,'M7'),(-3,'m7'),(2,'m7'),(-5,'7'),(4,'m7'),(-3,'7'),(2,'m7'),(-5,'7')),'B':P(key,(5,'M7'),(5,'m7'),(4,'m7'),(-3,'7'),(2,'m7'),(-5,'7'),(0,'M7'),(-5,'7')),'C':P(key,(-3,'m7'),(2,'7'),(-5,'m7'),(0,'7'),(5,'M7'),(-1,'h'),(4,'7'),(-3,'7')),'D':P(key,(2,'m7'),(-5,'7'),(0,'M7'),(-3,'m7'),(2,'m7'),(-5,'7'),(0,'69'),(-5,'7'))}
POP=lambda k:{'A':P(k,(0,'M'),(7-12,'M'),(-3,'m'),(5,'M'),(0,'M'),(-5,'M'),(5,'M'),(0,'M')),'B':P(k,(5,'M'),(0,'M'),(2,'m'),(-5,'M'),(5,'M'),(4,'m'),(2,'m'),(-5,'M')),'C':P(k,(-3,'m'),(4,'m'),(5,'M'),(0,'M'),(-3,'m'),(2,'m'),(-5,'M'),(-5,'M')),'D':P(k,(5,'M'),(-5,'M'),(0,'M'),(-3,'m'),(2,'m'),(-5,'M'),(0,'M'),(-5,'M'))}
MINOR=lambda k:{'A':P(k,(0,'m'),(5,'m'),(0,'m'),(-5,'7'),(0,'m'),(-4,'M'),(-5,'7'),(0,'m')),'B':P(k,(3,'M'),(-2,'M'),(-4,'M'),(-5,'7'),(5,'m'),(0,'m'),(-5,'7'),(-5,'7')),'C':P(k,(5,'m'),(-2,'M'),(3,'M'),(-4,'M'),(5,'m'),(-5,'7'),(0,'m'),(-5,'7'))}
OLDP={'A':P(55,(0,'M'),(-5,'M'),(-3,'m'),(-8,'m'),(-7,'M'),(0,'M'),(2,'m'),(-5,'M')),'B':P(55,(-5,'M'),(0,'M'),(-5,'M'),(-3,'m'),(2,'m'),(-3,'m'),(-5,'M'),(-5,'M')),'C':P(55,(-3,'m'),(2,'m'),(-1,'d'),(-3,'m'),(-7,'M'),(0,'M'),(-5,'M'),(0,'M'))}
FILM={'A':P(48,(0,'M'),(4,'m'),(5,'M'),(7,'M'),(9,'m'),(5,'M'),(2,'m'),(7,'M')),'B':P(48,(5,'M'),(7,'M'),(4,'m'),(9,'m'),(2,'m'),(7,'M'),(0,'M'),(0,'M')),'C':P(48,(9,'m'),(4,'m'),(5,'M'),(0,'M'),(2,'m'),(9,'m'),(5,'M'),(7,'M'))}
DR=lambda k:{'A':P(k,(0,'M7'),(5,'M7'),(-3,'m7'),(5,'M7'),(2,'m7'),(4,'m7'),(5,'M7'),(-5,'7')),'B':P(k,(5,'M7'),(4,'m7'),(2,'m7'),(0,'M7'),(-3,'m7'),(4,'m7'),(5,'M7'),(-5,'7')),'C':P(k,(-3,'m7'),(4,'m7'),(5,'M7'),(0,'M7'),(-3,'m7'),(2,'m7'),(-2,'M7'),(-5,'7'))}
def G():
    g={}
    g['gk']=Style(112,4,53,MAJ,JZ,J(53),[0,3,0,4],jazz(),R4,(64,81),True,{'A':GK})
    g['write']=Style(98,4,51,MAJ,{**JZ,0:(4,92,56,45),4:(66,84,72,55)},J(51),[4,0,3],jazz(comps=((0,.5),(1.5,1))),R4,(60,79),True,form='ABACADBA')
    g['knew']=Style(92,4,50,MAJ,{0:(24,94,54,35),1:(32,104,64,20),2:(70,92,72,45),3:(78,58,44,60),4:(12,72,80,45),9:(0,76,64,30)},{'A':P(50,(0,'M'),(-3,'7'),(2,'7'),(-5,'7'),(0,'M'),(-3,'7'),(2,'7'),(0,'M')),'B':P(50,(5,'M'),(6,'d'),(0,'M'),(-3,'7'),(2,'7'),(2,'7'),(-5,'7'),(-5,'7')),'C':P(50,(-3,'m'),(-3,'m'),(2,'7'),(2,'7'),(5,'M'),(0,'M'),(2,'7'),(-5,'7'))},[(2,-12),3,4],strum(),R4,(66,83),True,form='ABACABDA')           # scratching the head
    g['hilo']=Style(132,4,55,MAJ,{**JZ,0:(1,86,56,30),3:(56,60,40,55)},J(55),[0,3,4],jazz(brush=False),R4,(67,86),True,form='ABCABDAC')       # an evening at the casino
    g['map']=Style(126,4,50,MAJ,{0:(24,98,50,50),1:(32,104,64,20),2:(73,84,78,75),3:(12,74,40,50),4:(48,48,64,80),5:(21,66,46,60),9:(0,78,64,35)},{'A':P(50,(0,'M7'),(0,'69'),(2,'m7'),(-5,'7'),(4,'m7'),(-3,'7'),(2,'m7'),(-5,'7')),**{k:v for k,v in J(50).items() if k!='A'}},[2,(3,0),5],bossa,R4,(66,84),False,{'A':MAP})
    g['outline']=Style(104,4,55,MAJ,{0:(25,96,54,40),1:(32,98,64,20),2:(22,70,76,60),3:(110,62,44,60),4:(12,64,40,40),5:(73,78,70,65),9:(0,76,64,30)},POP(55),[5,2,3],strum(swing=False),R4,(67,84),form='AABCABDA')                 # on the road
    g['countries']=Style(116,4,53,MAJ,{0:(24,90,50,40),1:(33,100,64,20),2:(114,84,72,60),3:(12,76,44,45),4:(108,68,40,40),9:(0,82,64,30)},POP(53),[2,3],strum(mar=4,swing=False),R4,(65,84),form='ABACABDC')            # islands
    g['first']=Style(120,3,55,MAJ,{0:(6,88,54,55),1:(45,96,64,55),2:(71,80,80,70),3:(9,54,40,70),4:(48,56,64,75),5:(73,70,46,70)},OLDP,[2,(3,12),5],waltz(1,None,0,4),R3,(71,86),False,{'A':OLD})
    g['timeline']=Style(100,4,50,DOR,{0:(24,92,54,60),1:(43,86,64,50),2:(74,86,74,75),3:(6,62,40,60),4:(48,50,64,80),9:(0,70,64,45)},{'A':P(50,(0,'m'),(-2,'M'),(0,'m'),(-5,'m'),(3,'M'),(-2,'M'),(-5,'m'),(0,'m')),'B':P(50,(3,'M'),(3,'M'),(-2,'M'),(-2,'M'),(0,'m'),(5,'M'),(-5,'m'),(0,'m')),'C':P(50,(5,'M'),(0,'m'),(-2,'M'),(3,'M'),(5,'M'),(-2,'M'),(0,'m'),(0,'m'))},[2,3],strum(shaker=54,clap=41,mar=None,swing=False),R4,(69,86))   # a market in the Middle Ages
    g['lying']=Style(104,4,45,HARM,{0:(45,100,50,40),1:(32,116,64,20),2:(70,96,72,50),3:(11,76,40,70),4:(71,82,86,55),9:(40,86,64,35)},{'A':P(45,(0,'m'),(0,'m'),(5,'m'),(0,'m'),(8,'M'),(7,'7'),(0,'m'),(7,'7')),'B':P(45,(5,'m'),(0,'m'),(5,'m'),(7,'7'),(8,'M'),(3,'M'),(7,'7'),(7,'7')),'C':P(45,(0,'m'),(3,'M'),(5,'m'),(7,'7'),(0,'m'),(8,'M'),(7,'7'),(0,'m'))},[2,(4,12),2,4],tiptoe,R4,(57,76),True,{'A':LIE},vel=88)
    g['majority']=Style(92,4,50,MIN,{0:(45,86,50,45),1:(33,112,64,20),2:(11,84,72,65),3:(11,70,40,70),4:(65,66,80,60),9:(40,84,64,35)},MINOR(50),[2,4],tiptoe,CALM+R4[:2],(62,79),True)                                                      # psst
    g['intruder']=Style(112,4,52,MIN,{0:(45,96,50,45),1:(43,96,64,40),2:(12,84,78,50),3:(68,78,70,60),4:(75,68,46,60),9:(0,72,64,35)},MINOR(52),[3,(2,0),4],pluck,R4,(64,81))
    g['anagram']=Style(118,4,48,MAJ,{0:(45,94,52,45),1:(32,98,64,25),2:(12,80,74,45),3:(71,82,70,55),4:(9,64,44,60),9:(0,74,64,30)},POP(48),[3,(4,12),2],pluck,R4,(65,83),form='ABACABDA')
    g['flash']=Style(124,4,53,MAJ,{0:(45,92,52,40),1:(38,84,64,15),2:(12,82,78,45),3:(4,84,60,40),4:(11,80,44,55),9:(0,78,64,30)},POP(53),[3,4],pluck,RAG,(65,82),form='ABACBADA')
    g['emoji']=Style(116,3,48,MAJ,{0:(48,104,58,85),1:(43,96,72,70),2:(46,86,40,75),3:(60,92,84,85),4:(73,72,50,80),5:(9,52,90,80)},FILM,[(3,-12),0,4],waltz(1,0,2,None),R3,(72,88),False,{'A':CIN},room=.7)
    g['art']=Style(132,3,57,HARM,{0:(21,86,56,55),1:(32,98,64,25),2:(24,82,76,40),3:(40,70,44,60),4:(48,40,64,70)},{'A':P(57,(0,'m'),(0,'m'),(5,'m'),(0,'m'),(-1,'d'),(-5,'7'),(0,'m'),(-5,'7')),'B':P(57,(3,'M'),(-2,'M'),(3,'M'),(-2,'M'),(5,'m'),(0,'m'),(-5,'7'),(0,'m')),'C':P(57,(5,'m'),(0,'m'),(-5,'7'),(0,'m'),(-4,'M'),(5,'m'),(-5,'7'),(-5,'7'))},[0,3],waltz(1,2,None,None,True),R3,(69,86))      # painters in Paris
    g['draw']=Style(108,4,48,MAJ,{0:(24,96,54,35),1:(32,96,64,20),2:(78,72,70,60),3:(9,72,84,60),4:(12,70,40,40),9:(0,80,64,30)},POP(48),[2,3],strum(),R4,(69,86),True,{'A':DRW})
    g['doodle']=Style(96,4,55,MAJ,{0:(24,92,54,35),1:(32,94,64,20),2:(75,78,70,60),3:(12,82,80,50),4:(9,54,44,60),5:(74,72,58,60),9:(0,78,64,30)},POP(55),[3,2,5],strum(),R4,(67,85),True,form='ABACADBA')
    g['memory']=Style(90,4,53,MAJ,{0:(10,84,52,60),1:(32,90,64,25),2:(73,72,72,65),3:(11,72,44,60),4:(48,52,64,80),9:(0,62,64,40)},POP(53),[2,3],pluck,CALM,(67,84),room=.6)   # a music box: what was it again?
    g['blur']=Style(84,4,50,MAJ,{0:(46,88,52,75),1:(35,92,64,40),2:(11,78,76,75),3:(68,74,58,75),4:(48,62,64,85),9:(0,56,64,45)},DR(50),[2,3],dream(beat=True),CALM,(66,83),room=.7)
    g['stop']=Style(72,4,53,MAJ,{0:(108,72,50,75),1:(35,88,64,40),2:(4,80,72,65),3:(73,66,60,80),4:(89,58,64,80)},DR(53),[2,3],dream(),CALM,(65,82),room=.75)                                                                             # no beat, so nobody can count along
    g['cards']=Style(116,4,53,MAJ,{0:(105,74,52,30),1:(58,92,64,25),2:(71,84,74,45),3:(56,62,46,45),4:(57,70,82,45),9:(0,80,64,25)},{'A':P(53,(0,'M'),(-3,'7'),(2,'7'),(-5,'7'),(0,'M'),(-3,'7'),(2,'7'),(-5,'7')),'B':P(53,(5,'M'),(5,'M'),(0,'M'),(0,'M'),(2,'7'),(2,'7'),(-5,'7'),(-5,'7')),'C':P(53,(4,'7'),(4,'7'),(-3,'7'),(-3,'7'),(2,'7'),(2,'7'),(-5,'7'),(-5,'7'))},[2,(4,-12),3],oom(),RAG,(65,84),True)            # New Orleans
    g['quip']=Style(126,4,48,MAJ,{0:(45,84,52,30),1:(58,96,64,25),2:(70,90,72,40),3:(13,78,44,45),4:(72,66,82,45),9:(0,78,64,25)},{'A':P(48,(0,'M'),(0,'M'),(-5,'7'),(-5,'7'),(-5,'7'),(-5,'7'),(0,'M'),(-5,'7')),'B':P(48,(5,'M'),(0,'M'),(2,'7'),(-5,'7'),(5,'M'),(0,'M'),(-5,'7'),(0,'M')),'C':P(48,(-3,'m'),(4,'7'),(-3,'m'),(4,'7'),(5,'M'),(0,'M'),(2,'7'),(-5,'7'))},[(2,-12),3,4],oom(),RAG+R4[3:4],(69,86))         # the clowns
    g['darts']=Style(112,4,50,MIX,{0:(25,90,54,30),1:(32,98,64,20),2:(21,80,74,45),3:(40,74,44,50),4:(105,66,82,30),5:(73,72,58,55),9:(0,80,64,25)},{'A':P(50,(0,'M'),(0,'M'),(-2,'M'),(0,'M'),(0,'M'),(5,'M'),(-2,'M'),(0,'M')),'B':P(50,(5,'M'),(0,'M'),(5,'M'),(-2,'M'),(5,'M'),(0,'M'),(-2,'M'),(0,'M')),'C':P(50,(-3,'m'),(-2,'M'),(5,'M'),(0,'M'),(-3,'m'),(5,'M'),(-2,'M'),(-2,'M'))},[2,3,5],oom(1,0,True,4),[[(0,1),(1,.5),(1.5,.5),(2,1),(3,.5),(3.5,.5)],[(0,.5),(.5,.5),(1,.5),(1.5,.5),(2,1),(3,1)],[(0,1.5),(1.5,.5),(2,1),(3,1)]],(66,83))   # in the pub
    g['relay']=Style(148,4,53,MAJ,{0:(27,78,52,30),1:(33,102,64,15),2:(66,76,72,40),3:(16,66,44,35),4:(56,58,84,45),9:(0,86,64,25)},POP(53),[3,2,4],ska,R4,(65,82),form='ABACABDCAB')
    g['cups']=Style(102,4,52,MPENT,{0:(7,70,50,20),1:(36,96,64,10),2:(65,76,74,40),3:(4,82,56,40),4:(11,74,44,50),9:(0,84,64,20)},{'A':P(52,(0,'m7'),(0,'m7'),(5,'7'),(5,'7'),(0,'m7'),(0,'m7'),(5,'7'),(-5,'m7')),'B':P(52,(3,'M7'),(-2,'7'),(-4,'M7'),(-5,'m7'),(3,'M7'),(-2,'7'),(-4,'M7'),(-5,'7')),'C':P(52,(5,'m7'),(5,'m7'),(0,'m7'),(0,'m7'),(-4,'M7'),(-2,'7'),(0,'m7'),(0,'m7'))},[3,2,4],funk,R4,(64,83))
    g['padel']=Style(120,4,52,HARM,{0:(24,100,54,35),1:(32,98,64,20),2:(24,96,76,55),3:(56,58,44,60),4:(73,68,60,60),9:(0,84,64,30)},{'A':P(52,(0,'m'),(-2,'M'),(-4,'M'),(-5,'M'),(0,'m'),(-2,'M'),(-4,'M'),(-5,'M')),'B':P(52,(5,'m'),(0,'m'),(-4,'M'),(-5,'M'),(5,'m'),(0,'m'),(-5,'M'),(0,'m')),'C':P(52,(3,'M'),(-2,'M'),(0,'m'),(-5,'M'),(3,'M'),(-2,'M'),(-4,'M'),(-5,'M'))},[2,4,3],spain,R4,(64,83))
    g['chop']=Style(88,4,50,PENTA,{0:(107,88,50,60),1:(43,76,64,45),2:(77,76,72,75),3:(107,84,78,65),4:(48,46,64,80),9:(0,72,64,60)},{'A':P(50,(0,'M'),(0,'M'),(-3,'m'),(-3,'m'),(2,'m'),(-5,'M'),(0,'M'),(0,'M')),'B':P(50,(-3,'m'),(2,'m'),(0,'M'),(-3,'m'),(-3,'m'),(2,'m'),(-5,'M'),(-5,'M'))},[2,3],zen,CALM+R4[:2],(69,86),room=.65)
    g['croc']=Style(104,4,45,MPENT,{0:(108,92,52,45),1:(32,108,64,25),2:(12,86,76,45),3:(75,74,46,60),4:(70,78,60,50),9:(0,88,64,35)},{'A':P(45,(0,'m'),(0,'m'),(-2,'M'),(0,'m'),(0,'m'),(3,'M'),(-2,'M'),(0,'m')),'B':P(45,(5,'m'),(0,'m'),(5,'m'),(0,'m'),(3,'M'),(-2,'M'),(0,'m'),(0,'m'))},[2,3,(4,-12)],jungle,R4,(69,86))
    return g
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    g=G(); ids=sys.argv[1:] if len(sys.argv)>1 and sys.argv[1]!='x' else list(g); L={}
    def one(n):
        s,l=build(n,g[n]);render('game-'+n,s,l,g[n].room,.4,'80k');L['game-'+n]=(l,g[n].bpm)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one,ids))
    import json;json.dump({k:round(l*60/b,6) for k,(l,b) in sorted(L.items())},open('lengths.json','w'));print(len(L))
