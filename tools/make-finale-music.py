# Composes and plays the two pieces of the finale (own music): public/sounds/music/finale.mp3 and boss.mp3
# Needs: pip install mido numpy scipy; apt install fluidsynth fluid-soundfont-gm ffmpeg. Copy the mp3 files to public/sounds/music afterwards.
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
def boss():
    s=S(168);Q=lambda *a:s.n(*a)   # eighth = half a beat; a bar of 6/8 has 3 beats
    s.prog(0,43,118,72,70);s.prog(1,42,112,80,75);s.prog(2,48,104,50,85);s.prog(3,52,122,64,100);s.prog(4,57,100,84,80);s.prog(5,58,104,76,75);s.prog(6,60,96,40,90);s.prog(7,47,124,64,90);s.prog(8,14,92,64,110);s.prog(10,19,74,64,110);s.prog(11,44,88,56,95);s.prog(12,116,122,64,90);s.prog(13,53,96,64,115);s.prog(9,48,100,64,90)
    C=36
    seq={'A':[(C,'m')]*2+[(C+8,'M')]*2+[(C+1,'M')]*2+[(C+7,'7')]*2,
         'B':[(C,'m'),(C,'m'),(C+8,'M'),(C+8,'M'),(C+5,'m'),(C+5,'m'),(C+1,'M'),(C+7,'7')],
         'C':[(C+5,'m'),(C+1,'M'),(C,'m'),(C+7,'7'),(C+5,'m'),(C+1,'M'),(C+6,'d'),(C+7,'7')]}
    order=['A','B','B2','C','D']
    # own melody for the choir, one list of (beat, length, note) per 8 bars
    M1=[(0,4.5,72),(4.5,1.5,75),(6,4.5,74),(10.5,1.5,72),(12,4.5,77),(16.5,1.5,75),(18,3,73),(21,3,71)]
    M2=[(0,3,79),(3,3,75),(6,4.5,80),(10.5,1.5,79),(12,3,77),(15,3,80),(18,3,77),(21,3,74)]
    for si,o in enumerate(order):
        ch=seq[{'A':'A','B':'B','B2':'B','C':'C','D':'A'}[o]]
        for b,(r,k) in enumerate(ch):
            t=(si*8+b)*3;c=chord(r,k);quiet=o=='D'
            low=r if r<43 else r-12
            Q(0,low,t,2.9,104 if not quiet else 82);Q(5,low+(12 if low<30 else 0),t,2.6,(0 if quiet else 88) or 1)
            if not quiet:
                for i,off in enumerate([0,0,1 if k!='M' else 2,0,0,-1]):                                     # grinding low strings
                    p=[r+12,r+12,c[1]+12,r+12,c[2]+12,r+11][i];Q(1,p,t+i*.5,.42,104 if i in(0,3) else 78)
                for i in(0,1.5): Q(12,45 if i==0 else 50,t+i,.9,112 if i==0 else 88)
                Q(12,43,t+2.5,.4,78)
            else:
                for p in c[:3]: Q(10,p+12,t,2.95,62+b*4)
                if b%2==0: Q(12,40,t,1,70)
            Q(7,low+12 if low<36 else low,t,1.4,108 if not quiet else 70)
            if b%2==1 and not quiet:
                for i in range(3): Q(7,low+12 if low<36 else low,t+1.5+i*.5,.4,76+i*14)
            for p in c[:3]: Q(11,p+24,t,2.95,58 if o!='A' else 46+b*4)                                      # trembling strings
            if o in('B','B2'):
                for p in c[:3]: Q(3,p+24,t,2.9,78);Q(6,p+12,t,2.8,76)
            if o=='C':
                for i in(0,.5,1.5,2):                                                                      # the choir chants
                    for p in c[:3]: Q(3,p+24,t+i,.42,118 if i in(0,1.5) else 100)
                    for p in c[:3]: Q(4,p+12,t+i,.36,98)
                Q(2,c[2]+36,t,2.9,92);Q(2,c[1]+36,t,2.9,84)
        base=si*24
        if o=='A':
            for b in(0,4): Q(8,60,base+b*3,5,100);
            Q(8,55,base+18,5,92)
            for a,l,n in[(6,3,60),(9,3,63),(12,4.5,61),(18,3,59),(21,3,62)]: Q(6,n,base+a,l*.98,92)
        if o in('B','B2'):
            for a,l,n in(M1 if o=='B' else M2):
                Q(3,n,base+a,l*.98,112);Q(2,n,base+a,l*.98,100);Q(2,n+12 if o=='B2' else n-12,base+a,l*.98,84)
                if o=='B2': Q(4,n-12,base+a,l*.98,100)
        if o=='C': Q(8,60,base,5,96);Q(8,60,base+12,5,96)
        if o=='D':
            for a,l,n in[(0,6,72),(6,4.5,75),(10.5,1.5,74),(12,6,73),(18,3,71),(21,3,74)]: Q(13,n,base+a,l*.98,100)   # one lonely voice
            for i in range(12): Q(12,45,base+18+i*.5,.4,48+i*6)
        if o!='D': Q(9,57 if si%2 else 49,base,3,104)
    return s,120
for name,f in(('finale',quiz),('boss',boss)):
    s,L=f();s.save(name+'.mid',L);sec=L*60/s.bpm
    subprocess.run(['fluidsynth','-ni','-g','0.5','-r','44100','-o','synth.reverb.active=1','-o',f'synth.reverb.room-size={0.45 if name=="finale" else 0.82}','-o',f'synth.reverb.level={0.35 if name=="finale" else 0.75}','-F',name+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',name+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    eq='highpass=f=35,'+('acompressor=threshold=-16dB:ratio=3:attack=5:release=120,' if name=='finale' else 'bass=g=3:f=90,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=250,')
    subprocess.run(['ffmpeg','-y','-v','error','-i',name+'.wav','-af',eq+'loudnorm=I=-16:TP=-1.5:LRA=9:linear=true,aresample=44100',name+'-m.wav'],check=True)
    import numpy as np,scipy.io.wavfile as W
    sr,a=W.read(name+'-m.wav');a=a.astype(np.float64);n=int(sec*sr);h=sr//2;x=a[n-h:n+n+h].copy();f=int(.12*sr);w=np.linspace(0,1,f)[:,None]   # the end of the loop slides into what comes before its start
    x[h+n-f:h+n]=x[h+n-f:h+n]*np.sqrt(1-w)+x[h-f:h]*np.sqrt(w);x[h+n:]=x[h:h+h][:len(x)-h-n];W.write(name+'-l.wav',sr,np.clip(x,-32767,32767).astype(np.int16))
    subprocess.run(['ffmpeg','-y','-v','error','-i',name+'-l.wav','-b:a','160k','-metadata',f'title={"Last one standing" if name=="finale" else "Winner of the winners"}',name+'.mp3'],check=True)
    print(name,'loop',sec)
