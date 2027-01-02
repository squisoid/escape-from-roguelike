# Собирает src/range-tark.js: вариант «Как в Таркове» для звукового тира. Плотный удар из двух записей, лязг затвора, отдельно раскат улицы и вид издали.
import sys,re,os,json,glob,base64,subprocess,numpy as np
from concurrent.futures import ProcessPoolExecutor
from range_sfx import load,cut,SR,find,times,lib,W
def rs(x,r):  # скорость воспроизведения, как playbackRate
    n=int(len(x)/r);i=np.arange(n)*r;return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
def filt(x,lo=None,hi=None):
    n=len(x);X=np.fft.rfft(x,2*n,axis=0);f=np.fft.rfftfreq(2*n,1/SR)[:,None]
    if lo: X=X*(1/(1+(f/lo)**4))
    if hi: X=X*(1-1/(1+(f/hi)**4))
    return np.fft.irfft(X,axis=0)[:n]
HERE=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,W);os.makedirs('/tmp/rtark',exist_ok=True)
try: import ear # YAMNet: слышит ли он выстрел; без него сборка та же
except ImportError: ear=None
_=0;rng=np.random.default_rng(5)
t=open(HERE+'/../src/sfx-data.js').read();D=json.loads(t[t.index('{'):t.rindex('}')+1])
def old(n):
    p=f'/tmp/rtark/{n}_{os.getpid()}.mp3';open(p,'wb').write(base64.b64decode(D[n]));x=load(p);return x[int(np.argmax(np.abs(x).max(1)>.02)):]
def pk(x): return x/(np.abs(x).max()+1e-9)
def sat(x,d): return np.tanh(pk(x)*d)/np.tanh(d)      # насыщение: удар плотнее, хвост слышнее
def add(o,x,g,at=0):
    a=int(at*SR);n=min(len(o)-a,len(x));o[a:a+n]+=x[:n]*g
def env(n,hold,dec): t=np.arange(n)/SR;return np.exp(-np.maximum(0,t-hold)/dec)[:,None]
def fade(x,ln,part=.4):
    x=x[:int(ln*SR)].copy();k=int(part*len(x));x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]**2;return x
def src(s):
    return [filt(y,hi=75) for y in src0(s)] if s[0]=='159710' else src0(s)
def src0(s):
    k,ix=s[0],s[1:]
    if k in lib:
        f=find(lib[k][0]);return cut(f,times(f,.5,3),.5)
    return [y for tt in ix[0] for y in cut(f'{W}/fs/{k}.mp3',[tt],ix[1] if len(ix)>1 else .6)]
CC={}
def CR(k):
    if str(k) not in CC: CC[str(k)]=[pk(y) for y in src0(k)]
    return CC[str(k)]
def mid(k): f=find(lib[k][1]);return cut(f,times(f,1.6,2),1.6)
def TL(f):
    x=load(f'{W}/fs/{f[0]}.mp3')[int(f[1]*SR):int((f[1]+2.6)*SR)];return pk(x)
TAILS={'rifle':[[(('876005',.12),1,1),(('410552',.72),.5,1)],[(('410552',.7),.9,.97),(('876002',.5),.5,1)]],'pistol':[[(('410552',.72),1,1.2)],[(('410551',.84),1,1.15)]],'shot':[[(('410551',.84),1,.94),(('159710',.3),.5,1)],[(('410552',.72),1,.9),(('159710',.3),.5,.96)]]}
FAR=[load(W+'/fs/427597.mp3')[int(.59*SR):int(2.9*SR)],load(W+'/fs/541164.mp3')[int(.03*SR):int(2.4*SR)]]
# главный слой (удар), второй слой, раскат; rate; drive; low — удар в грудь; tail — сколько леса; mech — лязг затвора (громкость, сдвиг)
# Правило: запись того же ствола, а если её нет — того же калибра. 5.45 — АК-74 с freesound #157900 (CC BY), 7.62x54R — Мосинка, 9x18 — Bersa .380 (9x17, ближайший), .45 — 1911
A545=[('157900',[0.])]
G={
'ak74':dict(a=A545,b=A545[0],m=A545[0],r=1.,rb=1.,gb=.0,d=1.6,gm=.25,md=3,low=.3,tail=.42,mech=(.12,.045)),
'aks74u':dict(a=A545,b=A545[0],m=A545[0],r=1.06,rb=1.,gb=.0,d=2.4,gm=.45,md=4,low=.45,tail=.44,mech=(.14,.04)),
'rpk':dict(a=A545,b=A545[0],m=A545[0],r=.95,rb=.9,gb=.2,d=1.8,gm=.35,md=3,low=.45,tail=.48,mech=(.12,.05)),
'akm':dict(a=[('ak',)],b=('201670',[.1],.11),m='ak',r=.98,rb=1.,gb=.45,d=2.2,gm=1.1,md=7,low=.5,tail=.45,mech=(.13,.05)),
'val':dict(a=[('blk',)],b=('blk',),m='blk',r=1,rb=.9,gb=.3,d=1.8,gm=.75,md=4.5,low=.3,tail=.2,mech=(.2,.035)),
'm16':dict(a=[('ar15',)],b=('255217',[.6]),m='ar15',r=1.,rb=1.,gb=.5,d=2.4,gm=.75,md=4.5,low=.3,tail=.42,mech=(.10,.04)),
'pkm':dict(a=[('mosin',)],b=('160773',[.5],.2),m='mosin',r=1.05,rb=1.,gb=.5,d=2.8,gm=1.1,md=7,low=.6,tail=.5,mech=(.16,.05)),
'sks':dict(gm=1.1,md=7,a=[('sks',)],b=('ak',),m='sks',r=1,rb=.95,gb=.35,d=2.2,low=.3,tail=.5,mech=(.12,.06)),
'svd':dict(a=[('mosin',)],b=('mosin',),m='mosin',r=1.,rb=.9,gb=.4,d=2.,gm=1.1,md=7,low=.5,tail=.6,mech=(.12,.07)),
'mosin':dict(a=[('mosin',)],b=('mosin',),m='mosin',r=.95,rb=.84,gb=.5,d=1.8,gm=1.1,md=7,low=.6,tail=.65,mech=None),
'mp133':dict(t='shot',gm=.7,a=[('m12',)],b=('159710',[.1]),m='m12',r=1,rb=1,gb=.7,d=2.6,low=.2,tail=.45,mech=None),
'saiga':dict(t='shot',gm=.4,a=[('569309',[.1])],b=('moss',),m='moss',r=1,rb=1.,gb=.4,d=1.8,low=.2,tail=.42,mech=(.14,.05)),
'toz':dict(t='shot',gm=.7,a=[('nova',)],b=('159710',[.1]),m='nova',r=1,rb=.94,gb=.5,d=2.4,low=.25,tail=.48,mech=None),
'obrez':dict(t='shot',gm=.7,a=[('159710',[.1])],b=('nova',),m='nova',r=.92,rb=.9,gb=.8,d=3.4,low=.3,tail=.5,mech=None),
'pm':dict(t='pistol',gm=.8,md=5,a=[('pm',)],b=('pm',),m='pm',r=1,rb=1.1,gb=.3,d=2,low=.25,tail=.26,mech=(.12,.035)),
'aps':dict(t='pistol',gm=.8,md=5,a=[('pm',)],b=('pm',),m='pm',r=.95,rb=.88,gb=.4,d=2.2,low=.3,tail=.26,mech=(.16,.035)),
'deagle':dict(t='pistol',gm=.5,md=3,a=[('231243',[1.05],.8)],b=('151071',[.07]),m=('231243',[1.05],.8),r=1.,rb=1.,gb=.5,d=2.2,low=.5,tail=.4,mech=(.14,.045)),
'kedr':dict(t='pistol',gm=.9,md=6,a=[('pm',)],b=('pm',),m='pm',r=1.06,rb=.95,gb=.5,d=2.6,low=.25,tail=.24,mech=(.22,.03)),
'bizon':dict(t='pistol',gm=.9,md=6,a=[('pm',)],b=('pm',),m='pm',r=.9,rb=.82,gb=.5,d=2.6,low=.35,tail=.28,mech=(.22,.035)),
'mp5':dict(t='pistol',gm=.8,md=5,a=[('mp5',)],b=('201671',[.05],.08),m='mp5',r=1.,rb=1.,gb=.6,d=2.2,low=.25,tail=.28,mech=(.16,.03)),
'ump':dict(t='pistol',gm=.8,md=5,a=[('c45',)],b=('255216',[0.]),m='c45',r=.97,rb=.97,gb=.45,d=2.2,low=.45,tail=.28,mech=(.2,.045)),
}
def enc(x,br):
    o=f'/tmp/rtark/k{os.getpid()}.mp3';subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,o],input=(x*.95).astype(np.float32).tobytes(),check=True);return base64.b64encode(open(o,'rb').read()).decode()
def job(k):
    g=G[k];A=[y for s in g['a'] for y in src(s)];B=src(g['b']);M=mid(g['m']) if isinstance(g['m'],str) else src(g['m']);bolt=old('bolt');R={};S=[]
    TK=g.get('take',0);TA=A[TK%len(A)];TB=B[TK%len(B)];TM=M[0]
    for i in range(3): # один и тот же выстрел: разные записи подряд звучат как разное оружие; между тремя отличается только лязг затвора
        j=1;a=rs(TA,g['r']*j);b=rs(TB,g['rb']*j);m=rs(TM,j);n=int(.62*SR);o=np.zeros((n,2))
        # удар: главная запись, вторая под ней, середина раската телом
        add(o,sat(a,g['d'])*env(len(a),.05,.13),1);add(o,sat(b,g['d'])*env(len(b),.03,.09),g['gb']);add(o,sat(m,g.get('md',3))*env(len(m),.06,.12),g.get('gm',.45),.002)
        lo=pk(filt(rs(m,.7),lo=140,hi=38))*env(int(len(m)/.7),.03,.07)[:len(rs(m,.7))];add(o,lo,g['low'],.004)
        if g['mech']: q=pk(filt(rs(bolt,1.7*j),hi=900))[:int(.16*SR)];add(o,fade(q,.16),g['mech'][0]*2,g['mech'][1]+rng.uniform(0,.006))
        o=pk(sat(fade(o,.62,.45),1.6))*.6
        # щелчок в самом начале: сырая запись у ствола без насыщения, он и бьёт по ушам
        c=g['a'][0];c=CR(c);add(o,rs(c[TK%len(c)],g['r']*j)*env(len(rs(c[TK%len(c)],g['r']*j)),.006,.012),g.get('ck',.4));o=pk(o);R[f't_{k}_n{i}']=enc(o,'128k')
        S.append(o)
        if i<1:
            # раскат: настоящие записи того, как выстрел гаснет на улице; отдельно от удара, чтобы после очереди он дозвучал один
            z=np.zeros((int(2.4*SR),2))
            for f,g0,r0 in TAILS[g.get('t','rifle')][i]: w=TL(f);add(z,rs(w,r0*g['r']**.5*j),g0)
            add(z,pk(m)*(1-env(len(m),.06,.04)),.5);z=filt(z,hi=70);z[:int(.05*SR)]*=np.linspace(0,1,int(.05*SR))[:,None]**2;z=pk(fade(z,2.4,.6));R[f't_{k}_t{i}']=enc(z,'96k')
            # издали: удар стёрт, верхов мало, раскат главный
            f=np.zeros((int(2.5*SR),2));add(f,sat(filt(rs(FAR[i],g['r']**.5*(.94 if g['low']>.5 else 1)),lo=6500),1.5),.5 if g.get('t')!='pistol' else .3);add(f,sat(filt(m,lo=5200),2)*env(len(m),.06,.2),.8);add(f,z,.6,.03);f=pk(fade(f,2.5,.6));R[f't_{k}_x{i}']=enc(f,'96k')
            if i==0: full=np.zeros((int(2.5*SR),2));add(full,S[0],1);add(full,z,g['tail']);far=f
    o=S[0];L=lambda a,b:20*np.log10(np.sqrt((o[int(a*SR):int(b*SR)]**2).mean())+1e-9);X=np.abs(np.fft.rfft(o[:,0]))**2;fr=np.fft.rfftfreq(len(o),1/SR);s=X.sum();bd=[round(10*np.log10(X[(fr>=p)&(fr<q)].sum()/s)) for p,q in((0,120),(120,500),(500,2000),(2000,6000),(6000,20000))]
    ds=lambda z:np.interp(np.arange(0,len(z),SR/16000),np.arange(len(z)),z.mean(1)).astype('f4');sc=lambda z:ear and re.findall(r'(Gunshot, gunfire [\d.]+)',ear.ear('',ds(z)))+[ear.ear('',ds(z)).split('|')[1][:30]]
    return R,f"{k:7} {sc(full)} far {sc(far)} 0-30ms {L(0,.03):.0f} 30-100 {L(.03,.1):.0f} 100-250 {L(.1,.25):.0f} .25-.5 {L(.25,.5):.0f} | полосы {bd} | tail {g['tail']}"
if __name__=='__main__':
    A={}
    with ProcessPoolExecutor(4) as p:
        for r,i in p.map(job,G): A.update(r);print(i)
    f=HERE+'/../src/range-tark.js';open(f,'w').write('// Вариант «Как в Таркове» для тира (src/range.js); собирает tools/range_tark.py. MP3 в base64.\nObject.assign(RANGE_DATA, {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in A.items())+'\n});\nconst RANGE_TAIL = '+json.dumps({k:g['tail'] for k,g in G.items()})+';\n');print(len(A),os.path.getsize(f)//1024,'KB')
