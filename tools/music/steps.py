# The music of the finale in steps: every time the pedestals sink faster, the next, more stressful piece starts.
# finale-s1 ... s7 (final round), last-s1 ... s6 (winners' round). About 75 seconds each, longer than three questions can take. Needs make2.py and hunt.py next to it.
import sys,re; here=__file__.rsplit('/',1)[0]; sys.argv=[__file__]
m2=open(here+'/make2.py').read().split("if __name__")[0]; exec(m2.replace("open('make.py')","open(here+'/make.py')").replace("open(__file__.rsplit('/',1)[0]+'/make.py')","open(here+'/make.py')"))
ht=open(here+'/hunt.py').read()
lo=m2[m2.index("def long():"):m2.index("def render(")]; hu=ht[ht.index("def hunt():"):ht.rindex("if __name__")]
PF="s.prog(0,48,100,50,45);s.prog(1,38,114,64,10);s.prog(2,12,92,84,45);s.prog(3,61,98,72,50);s.prog(4,81,54,40,35);s.prog(5,47,122,64,55);s.prog(6,44,92,64,55);s.prog(7,45,100,90,40);s.prog(9,0,114,64,22)"
PH="s.prog(0,48,104,50,35);s.prog(1,38,116,64,10);s.prog(3,61,104,74,45);s.prog(4,81,66,40,30);s.prog(5,47,122,64,50);s.prog(6,44,96,64,50);s.prog(9,0,116,64,20);s.prog(2,12,92,84,40);s.prog(7,45,96,30,40)"
def make(src,name,first,progs,barvar,start):
    b=re.sub(r"    plan=\[.*?\]\n","",src,flags=re.S).replace(f"def {name}():","def _f(bpm,D,plan,keep,seed):")
    i=b.index("Q=lambda"); b=b[:b.index("\n")+1]+f"    if keep: s,_={first}()\n    else:\n        s=S(bpm);{progs}\n    s.bpm=bpm\n    "+b[i:]
    b=re.sub(r"; D=50\n","\n",b); b=re.sub(r"random\.Random\(\d+\)","random.Random(seed)",b); b=re.sub(rf"bar={start}\n",f"bar={start} if keep else 0\n",b); b=re.sub(r"    print\('bars',bar\);? ?","    ",b); ns=dict(globals()); exec(b,ns); return ns['_f']
import random
F=make(lo,'long','quiz',PF,'bar',32); H=make(hu,'hunt','sampA',PH,'bar',16)
def extra(s,k,bars,root,frm=0):   # what comes on top, from step to step
    Q=lambda *a:s.n(*a); s.prog(8,116,118,40,40); s.prog(10,14,96,64,80); s.prog(11,119,90,64,50); s.prog(12,80,50,90,25)
    for b in range(frm,bars):
        t=b*4; r=root(b)
        if k>=1:
            for q in range(16): Q(9,42,t+q*.25,.08,(60 if q%4==2 else 40)+k*3)
        if k>=2:
            for a,v in((0,112),(.75,84),(1.5,100),(2.5,92),(3,106),(3.5,86)): Q(8,45 if v>95 else 50,t+a,.4,v)
        if k>=3:
            for q in range(8): Q(9,36,t+q*.5,.1,110 if q%2==0 else 88)
            if b%8==6: Q(11,60,t+1,6.8,110)
        if k>=4:                                            # an alarm: two notes that rub against each other
            for q in range(8): Q(12,r+36+(q%2),t+q*.5,.45,52+k*5+(b%8)*3)
        if k>=5:
            for q in range(16): Q(9,38,t+q*.25,.08,34+(q%4==0)*26+(b%4)*6)
            if b%2==0: Q(10,r+12,t,3,104)
        if k>=6:
            for q in range(16): Q(8,57-(q%4)*3,t+q*.25,.2,96 if q%4==0 else 62)
            Q(9,57 if b%2 else 49,t,1.5,92)
FIN=[(144,50,[(0,'e','kbz x'),(0,'c','kbshdnmz')]),
 (150,51,[(0,'a','kbshdnm'),(0,'c','kbshdnmz'),(0,'b','kbshdnr'),(0,'c','kbshdnm l'),(0,'f','kbshdnmy'),(0,'d','kbshdntyu')]),
 (157,52,[(0,'c','kbshdnmr'),(0,'f','kbshdnt l'),(0,'b','kbshdnrm'),(0,'c','kbshdnty'),(0,'f','kbshdnmr'),(0,'d','kbshdntyu')]),
 (165,53,[(0,'f','kbshdnmr'),(0,'b','kbshdnrt'),(0,'c','kbshdnty'),(0,'f','kbshdnr l'),(0,'b','kbshdnrmt'),(0,'c','kbshdntym'),(0,'d','kbshdntyru')]),
 (174,54,[(0,'c','kbshdnrmt'),(0,'f','kbshdnrt l'),(0,'b','kbshdnrty'),(0,'f','kbshdnrmt'),(0,'d','kbshdntyr'),(0,'c','kbshdnrt l'),(0,'d','kbshdntyru')]),
 (184,55,[(0,'f','kbshdnrmt'),(0,'d','kbshdntyr'),(0,'b','kbshdnrmt'),(0,'f','kbshdnrty'),(1,'d','kbshdntyrm'),(1,'f','kbshdnrty'),(1,'d','kbshdntyru')]),
 (195,56,[(0,'d','kbshdntyrm'),(0,'f','kbshdnrty'),(1,'d','kbshdntyrm'),(1,'f','kbshdnrty'),(2,'d','kbshdntyrm'),(2,'b','kbshdnrtym'),(3,'f','kbshdnrty'),(3,'d','kbshdntyru')])]
def ramp(b,n,L): return [(b+(i*2)//2%4,1,L[i%len(L)]) for i in range(n)]
LAST=[(178,[(40,1,'bskhntm'),(41,1,'bskhntry'),(38,1,'bskhnmr'),(42,1,'bskhntlf'),(40,1,'bskhntyf')]),
 (185,ramp(41,7,['bskhntm','bskhntr','bskhntmy','bskhntrlf'])),(192,ramp(42,8,['bskhntrm','bskhntry','bskhntrl','bskhntrmf'])),
 (200,ramp(43,8,['bskhntrm','bskhntrym','bskhntryl','bskhntryf'])),(209,ramp(44,8,['bskhntrym','bskhntryl','bskhntrymf'])),(219,ramp(45,9,['bskhntrym','bskhntrylf','bskhntrymf']))]
L={}
def one(j):
    kind,k=j
    if kind=='finale': bpm,D,plan=FIN[k]; s,n=F(bpm,D,plan,k==0,20+k); base=lambda b:D+[p[0] for p in plan][min(b//8,len(plan)-1)] if k else D
    else: bpm,plan=LAST[k]; s,n=H(bpm,50,plan,k==0,40+k); base=lambda b:plan[min(b//8,len(plan)-1)][0]+(b%8)//2
    s.bpm=bpm; bars=n//4; extra(s,k if kind=='finale' else min(6,k+(1 if k else 0)),bars,base); nm=f'{kind}-s{k+1}'; render(nm,s,n,.4,.3,'112k'); L[nm]=round(n*60/bpm,6)
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as ex: list(ex.map(one,[('finale',k) for k in range(7)]+[('last',k) for k in range(6)]))
import json; json.dump(dict(sorted(L.items())),open('steps.json','w'))
