# More recordings for "Guess the sound" from ESC-50: every recording is a round of its own (the 186 first files stay as they are)
import re,json,csv,subprocess,os,sys,numpy as np,pandas as pd,collections
E='/home/claude/karolpiczak/esc-50/';G='/home/claude/game-night/';T=G+'tools/data/';OUT=G+'public/sounds/quiz/'
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ar','44100','-ac','1','-'],capture_output=True,check=True).stdout,np.float32)
def clean(x):
    x=x-x.mean();fr=x[:len(x)//441*441].reshape(-1,441);db=20*np.log10(np.sqrt((fr**2).mean(1)+1e-12));pk=np.percentile(db,99);on=np.where(db>max(pk-34,-62))[0]
    a=max(0,on[0]*441-1300);b=min(len(x),(on[-1]+1)*441+4000);x=x[a:b].copy()
    f=220;x[:f]*=np.linspace(0,1,f);f=min(2600,len(x)//3);x[-f:]*=np.linspace(1,0,f)
    e=np.sqrt((x[:len(x)//441*441].reshape(-1,441)**2).mean(1));loud=e[e>e.max()*.12];x=x*(.17/np.sqrt((loud**2).mean()))
    k=abs(x)>.6;x[k]=np.sign(x[k])*(.6+.35*np.tanh((abs(x[k])-.6)/.35));return x
lic={};cls=None
for l in open(E+'LICENSE',encoding='utf8',errors='replace'):
    m=re.match(r'- \[(\S+)\.ogg\]: clip derived from (.*?) \((http\S+)\) by (.*) \[(.*?)\]',l)
    if m: lic[m[1]]=m.groups()[1:]
H=pd.read_excel(E+'meta/esc50-human.xlsx',sheet_name='By class, recording').values.tolist();acc=collections.defaultdict(list)
for n,ok,tot,a in H:
    n=str(n)
    if n.endswith('.ogg'): acc[cls].append((a,tot,n[:-4]))
    else: cls=n
wav={};
for r in csv.DictReader(open(E+'meta/esc50.csv')): wav['%s-%s-%s'%(r['fold'],r['src_file'],r['take'])]=r['filename']
CR=G+'docs/SOUND-CREDITS.md';cr=open(CR,encoding='utf8').read()
usedurl=set(re.findall(r'/sounds/(\d+)/',cr))|{'71162'}
rows=[l.split('|') for l in open(T+'sounds.txt',encoding='utf8').read().strip().split('\n') if l[0]!='#'];res=[]
cand={}
for k,ic,en,de,sv,wr in rows:
    if k.startswith('file:'): continue
    L=[x for x in acc[k] if x[0]>=.99 and x[1]>=2 and x[2] in lic and lic[x[2]][3] in ('CC0','CC-BY') and re.search(r'/sounds/(\d+)',lic[x[2]][1])[1] not in usedurl and x[2] in wav]
    L.sort(key=lambda x:(lic[x[2]][3]!='CC0',-x[1],x[2]));seen=set();c=[]
    for a,t,n in L:
        s=n.split('-')[1]
        if s in seen or len(c)>=3: continue
        x=load(E+'audio/'+wav[n]);clip=(abs(x)>.985).mean()*1e4
        if clip>25 or abs(x).max()<.02: continue
        seen.add(s);c.append(n)
    cand[k]=c
print({k:len(v) for k,v in cand.items()});WANT=int(sys.argv[1]);pick=[]
for i in range(3):
    for k,*_ in rows:
        if k in cand and len(cand[k])>i and len(pick)<WANT: pick.append((k,cand[k][i]))
print(len(pick));more=collections.defaultdict(list);n=186;add='';I={r[0]:r for r in rows};tot=0
for k,c in pick:
    n+=1;f=f's{n:03d}.mp3';x=clean(load(E+'audio/'+wav[c]));x=np.concatenate([x,np.zeros(int(44100*(1.1 if len(x)>88200 else .8)),np.float32)]).astype(np.float32)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-','-c:a','libmp3lame','-b:a','112k','-map_metadata','-1',OUT+f],input=x.tobytes(),check=True);tot+=os.path.getsize(OUT+f)
    more[k].append([f,round(len(x)/44100,2)]);t,u,b,lc=lic[c];add+=f'| {I[k][1]} {I[k][2]} | {f} | [{t.replace("|","")}]({u}) by {b}'+('' if lc=='CC0' else f' ({lc}, shortened and made louder)')+' |\n'
q=json.load(open(G+'lib/sound-quiz.json',encoding='utf8'))
for r,s in zip(rows,q): s['more']=more.get(r[0],[])
open(G+'lib/sound-quiz.json','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(d,ensure_ascii=False) for d in q)+'\n]\n')
open(CR,'w',encoding='utf8').write(re.sub(r'(\| s186\.mp3 \|.*\n)(\| .*\n)*',lambda m:m[1]+add,cr).replace('Public domain (CC0) recordings from freesound.org, collected','Recordings from freesound.org, public domain (CC0) unless another licence is named, collected'))
print(n,tot//1024,'KB',collections.Counter(lic[c][3] for _,c in pick))
