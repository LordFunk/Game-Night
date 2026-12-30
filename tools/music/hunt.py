# Building block for steps.py
import sys,random; sys.argv=['x']; exec(open(__file__.rsplit('/',1)[0]+'/make2.py').read().split("if __name__")[0])
def hunt():
    s,_=sampA(); Q=lambda *a:s.n(*a); s.prog(2,12,92,84,40); s.prog(7,45,96,30,40); rnd=random.Random(11)
    # layers: b bass, s strings, k kick, h hats+clock, n snare, t trembling strings, r brass, y alarm, m marimba, z pizzicato, x heartbeat instead of the bass, l long brass line, f fast snare at the end
    # base note of the 8 bars, half steps up per 2 bars, layers
    plan=[(40,1,'xhtz'),(41,1,'bskhntm'),(43,1,'bskhntry'),(38,1,'bskhnmr'),(42,1,'bskhntlf'),
          (39,0,'xhty'),(40,1,'bskhtm'),(44,1,'bskhntzr'),(41,1,'bskhntrm'),(45,1,'bskhntryf'),
          (37,1,'xhtzm'),(40,1,'bskhnlz'),(42,1,'bskhntrm'),(44,1,'bskhntry'),(46,1,'bskhntrylf')]
    figs=[[0,1,0,3],[0,3,1,3],[3,1,0,1],[0,1,3,6],[6,3,1,0],[0,6,3,1]]; bar=16
    for si,(base,up,L) in enumerate(plan):
        f1,f2=rnd.sample(figs,2); br=rnd.choice([[0,.75,1.5],[0,1.5,3],[.5,1,2.5],[0,.5,2.75],[0,.75,2.25,3]]); mo=sorted(rnd.sample([0,.5,.75,1.5,2,2.25,3,3.5],5)); ju=rnd.choice([(3,6),(2,5),(3,7),(1,6)])
        for i in range(8):
            t=bar*4;r=base+(i//2)*up;c=[r,r+3,r+6 if i%2 else r+7];low=r
            while low>43: low-=12
            on=lambda x:x in L
            if on('b'):
                for q in range(16): Q(1,low-12+(12 if low-12<30 else 0)+(12 if q%8 in ju else 0),t+q*.25,.2,108 if q%4==0 else 84)
            if on('x'):
                for a in(0,.5,2,2.5): Q(5,low,t+a,.4,118 if a%2==0 else 90);Q(1,low-12+(12 if low-12<28 else 0),t+a,.3,96)
            if on('s'):
                f=f1 if i%4<2 else f2
                for q in range(16): Q(0,r+f[q%4]+24+(12 if q%8==7 else 0),t+q*.25,.16,104 if q%4==0 else 80)
            if on('k'):
                for q in range(4): Q(9,36,t+q,.2,114)
            if on('h'):
                for q in range(4): Q(9,76 if q%2==0 else 77,t+q,.2,98);Q(9,42,t+q+.5,.1,72)
                if on('x') and i>=4:
                    for q in range(8): Q(9,77,t+q*.5+.25,.1,70+i*4)          # the clock doubles its speed
            if on('n'):
                for q in(1,3): Q(9,38,t+q,.2,102)
            if on('t'):
                for p in c: Q(6,p+24,t,3.9,58+i*6)
            if on('r'):
                for a in br: [Q(3,p+12,t+a,.35,112) for p in c]
            if on('y'):
                for q in range(8): Q(4,r+36+(1 if q%2 else 0),t+q*.5,.45,88)
            if on('m'):
                for n,a in enumerate(mo): Q(2,c[(n+i)%3]+24+(12 if n==4 else 0),t+a,.25,98)
            if on('z'):
                for q in range(8): Q(7,c[[0,1,2,1,0,2,1,2][q]]+24,t+q*.5,.3,88)
            if on('l'):
                Q(3,c[i%3]+12,t,3.8,104);Q(3,c[(i+1)%3]+24-12,t+2,1.9,96)
            if not on('x'): Q(5,low,t,.5,112);Q(5,low,t+2.5,.4,100)
            if i%4==3 and on('n'): [Q(9,38,t+2+q*.25,.1,70+q*7) for q in range(8)]
            if on('f') and i>=6: [Q(9,38,t+q*.25,.1,40+((i-6)*16+q)*2.4) for q in range(16)]
            if i%4==0: Q(9,49,t,2,106 if on('k') else 60)
            bar+=1
    print('bars',bar);return s,bar*4
if __name__=='__main__' or 1:
    s,L=hunt();render('boss',s,L,.4,.3)
