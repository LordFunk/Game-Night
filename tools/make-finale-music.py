# Composes and plays the music of the finale (own music): writes finale.mp3 (5 minutes) and boss.mp3 (3 minutes, for the last round), copy them to public/sounds/music
# Needs: pip install mido numpy scipy; apt install fluidsynth fluid-soundfont-gm ffmpeg
import random
import mido,subprocess,sys
from mido import Message,MidiFile,MidiTrack,MetaMessage
PPQ=480
class S:
    def __init__(s,bpm): s.ev=[];s.bpm=bpm
    def prog(s,ch,p,vol=100,pan=64,rev=60):
        s.ev+=[(0,0,Message('program_change',channel=ch,program=p)),(0,0,Message('control_change',channel=ch,control=7,value=vol)),(0,0,Message('control_change',channel=ch,control=10,value=pan)),(0,0,Message('control_change',channel=ch,control=91,value=rev))]
    def n(s,ch,p,t,d,v):
        s.ev+=[(int(t*PPQ),2,Message('note_on',channel=ch,note=int(p),velocity=max(1,min(127,int(v))))),(int((t+d)*PPQ)-2,1,Message('note_off',channel=ch,note=int(p)))]
    def save(s,f,length):
        m=MidiFile(ticks_per_beat=PPQ);tr=MidiTrack();m.tracks.append(tr);tr.append(MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        ev=list(s.ev)+[(a+int(k*length*PPQ),o,x) for k in(1,2) for a,o,x in s.ev if x.type.startswith('note')]   # three times: the middle one carries the tail of the first
        ev.sort(key=lambda e:(e[0],e[1]));last=0
        for a,o,x in ev: tr.append(x.copy(time=a-last));last=a
        m.save(f)
def chord(root,kind): return {'m':[0,3,7],'M':[0,4,7],'d':[0,3,6],'7':[0,4,7,10],'s':[0,5,7]}[kind] and [root+i for i in {'m':[0,3,7],'M':[0,4,7],'d':[0,3,6],'7':[0,4,7,10],'s':[0,5,7]}[kind]]

def quiz():
    s=S(144);Q=lambda *a:s.n(*a)
    s.prog(0,48,96,50,50);s.prog(1,38,112,64,10);s.prog(2,12,88,84,50);s.prog(3,61,92,72,55);s.prog(4,81,46,40,40);s.prog(5,47,120,64,60);s.prog(6,44,84,64,60);s.prog(7,45,100,90,40);s.prog(9,0,110,64,25)
    D=50
    A=[(D,'m'),(D,'m'),(46,'M'),(45,'7'),(D,'m'),(D,'m'),(43,'m'),(45,'7')]
    B=[(43,'m'),(D,'m'),(51,'M'),(45,'7')]*2
    R=[(43,'m'),(44,'d'),(45,'7'),(45,'7')]; R=[(D,'m'),(51,'M'),(52,'d'),(53,'M'),(43,'m'),(44,'d'),(45,'7'),(45,'7')]
    bars=A+A+B+R
    for b,(r,k) in enumerate(bars):
        t=b*4;c=chord(r,k);sec=b//8;low=r-12 if r>=46 else r
        for i in range(8): Q(1,low-0+(12 if i in(3,6) else 0),t+i*.5,.4,104 if i%2==0 else 86)             # pulsing bass
        pat=[0,2,1,2,0,2,1,2] if sec!=2 else [0,1,2,1,0,1,2,1]
        for i in range(16):                                                                                  # nervous strings
            p=c[pat[i%8]%3]+12+(12 if sec in(1,3) and i%4==3 else 0);Q(0,p,t+i*.25,.16,92 if i%4==0 else 66)
        for i in range(4): Q(9,76 if i%2==0 else 77,t+i,.2,104)                                              # the clock
        for i in range(8): Q(9,42,t+i*.5,.1,54 if i%2 else 36)
        for i in ([0,1,2,3] if sec!=2 else [0,1.5,2,3.5]): Q(9,36,t+i,.2,106)
        if sec>=1:
            for i in(1,3): Q(9,38,t+i,.2,74 if sec==1 else 88)
            for i in(0,.75,1.5,2.5,3.25): Q(2,c[int(i*4)%3]+24,t+i,.3,88)
        if sec==2:
            for i,l in((0,.4),(1.5,.4),(3,.75)):
                for p in c[:3]: Q(3,p+12,t+i,l,104)
        if sec==3:
            for p in c[:3]: Q(6,p+12+(b-24)//4*0,t,3.9,60+(b-24)*7)
            for i in range(8): Q(4,c[i%3]+24,t+i*.5,.4,50+(b-24)*6)
            if b%2==0:
                for p in c[:3]: Q(3,p+12,t,1.4,84+(b-24)*4)
        if sec<2:
            for i in(0,2.5): Q(7,c[2]+24,t+i,.3,84);
            for i in(0.5,3): Q(7,c[0]+24,t+i,.3,78)
        Q(5,low,t,.9,96)
        if b%4==3:
            for i in range(4): Q(5,45-12+12,t+3+i*.25,.2,70+i*14)
    for b in(0,8,16,24): Q(9,49,b*4,2,96)
    for i in range(32): Q(9,38,30*4+i*.25,.2,34+i*2.7)                                                     # drum roll into the start again
    for i in range(8): Q(5,45,31*4+i*.5,.4,80+i*6)
    return s,128
def long():
    s,_=quiz(); s.ev=[e for e in s.ev if not(e[2].type.startswith('note') and False)]
    # the drum roll at the end of bar 32 stays: it leads into the next part
    Q=lambda *a:s.n(*a); rnd=random.Random(7); D=50
    P={'a':[(0,'m'),(0,'m'),(-4,'M'),(-5,'7')]*2,'b':[(-7,'m'),(0,'m'),(1,'M'),(-5,'7')]*2,'c':[(0,'m'),(-2,'M'),(-4,'M'),(-5,'7'),(0,'m'),(3,'M'),(-7,'m'),(-5,'7')],
       'd':[(0,'m'),(1,'M'),(2,'d'),(3,'M'),(-7,'m'),(-6,'d'),(-5,'7'),(-5,'7')],'e':[(0,'m')]*4+[(-4,'M')]*2+[(-5,'7')]*2,'f':[(0,'m'),(-1,'d'),(-2,'m'),(-3,'d'),(-4,'M'),(-7,'m'),(-6,'d'),(-5,'7')]}
    # key, chords, layers: k clock, b bass, s strings, h hats, d drum, n snare, m marimba, z pizzicato, r brass stabs, t trembling strings, y synth, l long brass line, u drum roll at the end, x half the bass
    plan=[(0,'e','kbz x'),(0,'c','kbshdz'),(0,'c','kbshdnmz'),(0,'b','kbshdnr'),(2,'a','kbshdnm l'),(2,'d','kbshdntyu'),
          (2,'e','k x z t'),(5,'c','kbshdm'),(5,'f','kbshdnmr'),(5,'b','kbshdnr l'),(5,'d','kbshdntyu'),(3,'e','kb x m'),
          (3,'c','kbshdzm'),(3,'f','kbshdnt l'),(3,'b','kbshdnry'),(0,'e','k x t z'),(0,'f','kbshdnm l'),(0,'c','kbshdnrty'),(0,'d','kbshdntyru')]
    bar=32
    for si,(key,pr,L) in enumerate(plan):
        sp=[rnd.sample([0,1,2,0,1,2,1,2],8) for _ in range(2)]; sp=[[0]+x[1:] for x in sp]; mot=sorted(rnd.sample([0,.5,.75,1,1.5,2,2.25,2.5,3,3.25,3.5],5)); mot2=sorted(rnd.sample([0,.5,1,1.5,1.75,2.5,3,3.5],4)); mel=[rnd.choice([0,1,2]) for _ in range(10)]; jump=rnd.sample(range(2,8),2)
        stab=rnd.choice([[(0,.4),(1.5,.4),(3,.75)],[(0,.3),(.75,.3),(2.5,.9)],[(0,.8),(2,.3),(2.5,.3),(3.25,.5)]]); kick=rnd.choice([[0,1,2,3],[0,1.5,2,3.5],[0,.75,2,2.75,3.5]])
        for i,(o,k) in enumerate(P[pr]):
            t=bar*4;r=D+key+o;c=chord(r,k);low=r
            while low>45: low-=12
            up=i/7
            if 'k' in L:
                for q in range(4): Q(9,76 if q%2==0 else 77,t+q,.2,104)
            if 'b' in L and 'x' not in L:
                for q in range(8): Q(1,low+(12 if q in jump else 0),t+q*.5,.4,104 if q%2==0 else 86)
            elif 'x' in L:
                for q in(0,.5,2,2.5): Q(1,low,t+q,.35,96)                       # like a heartbeat
            if 's' in L:
                pat=sp[i%2]
                for q in range(16): Q(0,c[pat[q%8]%3]+12+(12 if ('l' in L or 'y' in L) and q%4==3 else 0),t+q*.25,.16,92 if q%4==0 else 66)
            if 'h' in L:
                for q in range(8): Q(9,42 if q!=7 or i%2==0 else 46,t+q*.5,.1,56 if q%2 else 38)
            if 'd' in L:
                for q in kick: Q(9,36,t+q,.2,106)
            if 'n' in L:
                for q in(1,3): Q(9,38,t+q,.2,86)
                if i%4==3: 
                    for q in(3.25,3.5,3.75): Q(9,38,t+q,.1,60+q*8)
            if 'm' in L:
                for q,a in enumerate(mot): Q(2,c[mel[(q+i)%10]]+24,t+a,.3,90)
            if 'z' in L:
                for q,a in enumerate(mot2): Q(7,c[mel[(q*2+i)%10]]+24+(12 if q==3 and i%2 else 0),t+a,.3,86)
            if 'r' in L:
                for a,l in stab:
                    for p in c[:3]: Q(3,p+12,t+a,l,102)
            if 't' in L:
                for p in c[:3]: Q(6,p+12,t,3.9,54+up*44)
            if 'y' in L:
                for q in range(8): Q(4,c[(q+i)%3]+24,t+q*.5,.4,48+up*42)
            if 'l' in L:                                                       # a long line that climbs
                Q(3,c[i%3]+12+(12 if i>4 else 0),t,3.8 if i%2 else 1.9,88+up*20)
                if i%2==0: Q(3,c[(i+1)%3]+12+(12 if i>4 else 0),t+2,1.9,92)
            Q(5,low,t,.9,96 if 'd' in L else 78)
            if i%4==3:
                for q in range(4): Q(5,low,t+3+q*.25,.2,66+q*14)
            if 'u' in L and i>=6:
                for q in range(16): Q(9,38,t+q*.25,.2,34+((i-6)*16+q)*2.6)
            bar+=1
        Q(9,49,(bar-8)*4,2,96 if 'd' in L else 60)
    print('bars',bar); return s,bar*4
def render(name,s,L,room=.45,lev=.35,kb='128k',loop=True):
    import numpy as np,scipy.io.wavfile as W
    s.save(name+'.mid',L);sec=L*60/s.bpm
    subprocess.run(['fluidsynth','-ni','-g','0.5','-r','44100','-o','synth.reverb.active=1','-o',f'synth.reverb.room-size={room}','-o',f'synth.reverb.level={lev}','-F',name+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',name+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['ffmpeg','-y','-v','error','-i',name+'.wav','-t',str(sec*2+3),'-af','highpass=f=35,acompressor=threshold=-16dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-1.5:LRA=9:linear=true,aresample=44100',name+'-m.wav'],check=True)
    sr,a=W.read(name+'-m.wav');a=a.astype(np.float64);n=int(sec*sr);h=sr//2
    if loop:
        x=a[n-h:n+n+h].copy();f=int(.12*sr);w=np.linspace(0,1,f)[:,None];x[h+n-f:h+n]=x[h+n-f:h+n]*np.sqrt(1-w)+x[h-f:h]*np.sqrt(w);x[h+n:]=x[h:h+h][:len(x)-h-n]
    else: x=a[:n+2*sr].copy();x[n:]*=np.linspace(1,0,len(x)-n)[:,None]**2
    W.write(name+'-l.wav',sr,np.clip(x,-32767,32767).astype(np.int16));subprocess.run(['ffmpeg','-y','-v','error','-i',name+'-l.wav','-b:a',kb,name+'.mp3'],check=True);print(name,'seconds',sec,'levels',[round(float(20*np.log10(np.sqrt((x[k:k+sr*8]**2).mean())/32768+1e-9)),1) for k in range(0,len(x)-sr,sr*8)])
def sampA():   # the hunt: very fast, everything pushes up half a step again and again
    s=S(178);Q=lambda *a:s.n(*a);s.prog(0,48,104,50,35);s.prog(1,38,116,64,10);s.prog(3,61,104,74,45);s.prog(4,81,66,40,30);s.prog(5,47,122,64,50);s.prog(6,44,96,64,50);s.prog(8,13,96,84,40);s.prog(9,0,116,64,20)
    for b in range(16):
        t=b*4;r=40+b//2 if b<14 else 47;c=[r,r+3,r+6 if b%2 else r+7]
        for q in range(16): Q(1,r-12+(12 if q%8 in(3,6) else 0),t+q*.25,.2,108 if q%4==0 else 84)
        for q in range(16): Q(0,[c[0],c[0]+1,c[0],c[1]][q%4]+24+(12 if q%8==7 else 0),t+q*.25,.16,104 if q%4==0 else 80)
        for q in range(4): Q(9,36,t+q,.2,114);Q(9,42,t+q+.5,.1,72);Q(9,76 if q%2==0 else 77,t+q,.2,96)
        for q in(1,3): Q(9,38,t+q,.2,102)
        for p in c: Q(6,p+24,t,3.9,60+b*3)
        if b>=4:
            for a in(0,.75,1.5): [Q(3,p+12,t+a,.35,112) for p in c]
        if b>=8:
            for q in range(8): Q(4,r+36+(1 if q%2 else 0),t+q*.5,.45,92)      # two notes rub against each other: an alarm
        Q(5,r-(0 if r<45 else 12),t,.5,112);Q(5,r-(0 if r<45 else 12),t+2.5,.4,100)
        if b%4==3: [Q(9,38,t+2+q*.25,.1,70+q*7) for q in range(8)]
        if b%4==0: Q(9,49,t,2,106)
    return s,64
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
if __name__=='__main__':
    s,L=long();render('finale',s,L)
    s,L=hunt();render('boss',s,L,.4,.3)
