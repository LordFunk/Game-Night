# Drum layers for the finale: 8 bars each, in time with finale.mp3 (144) and boss.mp3 (178). The game adds one each time the speed goes up.
# No notes, only drums, so they fit every key of the music. Needs make2.py next to it.
import sys; exec(open(__file__.rsplit('/',1)[0]+'/make2.py').read().split("# ---- samples")[0])
def layer(bpm,n):
    s=S(bpm);Q=lambda *a:s.n(*a);s.prog(0,116,120,54,45);s.prog(1,119,96,64,60);s.prog(2,117,112,76,40);s.prog(9,0,112,64,20)
    for b in range(8):
        t=b*4
        if n==1:      # the clock runs twice as fast, nervous cymbals
            for q in range(16): Q(9,42,t+q*.25,.1,78 if q%4==2 else 50 if q%2 else 62)
            for q in range(8): Q(9,76 if q%2==0 else 77,t+q*.5,.1,96)
            if b%4==3: [Q(9,46,t+3+q*.5,.2,72) for q in(0,1)]
        if n==2:      # big drums push from below
            for a,v in((0,118),(.75,88),(1.5,104),(2.5,96),(3,112),(3.5,92)): Q(0,45 if v>100 else 50,t+a,.5,v)
            for a in(1,3): Q(9,39,t+a,.1,92);Q(9,38,t+a,.1,84)
            for q in range(16): Q(9,38,t+q*.25,.08,30+(q%4==3)*18)
            if b%4==2: Q(1,60,t+2,5.8,104)                    # a cymbal played backwards
            if b%4==3: [Q(2,57-q*2,t+2+q*.25,.3,84+q*5) for q in range(8)]
        if n==3:      # a racing heart, no pause any more
            for q in range(8): Q(9,36,t+q*.5,.1,118 if q%2==0 else 96)
            for q in range(4): Q(9,53,t+q,.2,74);Q(9,53,t+q+.5,.2,58)
            for q in range(16): Q(0,57-(q%4)*3,t+q*.25,.2,100 if q%4==0 else 66)
            for a in(1.5,1.75,3.25,3.5,3.75): Q(9,38,t+a,.1,96)
            if b%2==0: Q(9,49,t,2,100)
            if b%4==3: [Q(9,38,t+2+q*.125,.06,56+q*4) for q in range(16)]
    return s,32
for name,bpm in(('finale',144),('boss',178)):
    for n in(1,2,3): s,L=layer(bpm,n);render(f'{name}-{n}',s,L,.4,.25,'96k')
