# Собирает src/range-sonniss.js для звукового тира из бесплатных наборов Sonniss GDC (папка sonniss-guns от get-sonniss.bat).
# Запуск: python tools/range_sonniss.py <папка sonniss-guns>. Чего нет в папке, берётся прямо из архивов Sonniss*.zip рядом с ней. Нужны ffmpeg и numpy. Исходные файлы в репозиторий не кладём: лицензия не даёт раздавать их как звуки.
import sys,os,re,glob,html,zipfile,json,base64,subprocess,numpy as np
SR=44100;D=sys.argv[1];HERE=os.path.dirname(os.path.abspath(__file__))
ZP=[]
def find(p): # путь к файлу или содержимое из архива
    g=[f for f in glob.glob(os.path.join(glob.escape(D),'*.wav')) if p in os.path.basename(f)]
    if len(g)==1: return g[0]
    assert not g,(p,len(g))
    if not ZP:
        for z in sorted(glob.glob(os.path.join(glob.escape(os.path.dirname(os.path.abspath(D))),'Sonniss*.zip'))): q=zipfile.ZipFile(z);ZP.extend((q,n) for n in q.namelist() if n.lower().endswith('.wav') and '__MACOSX' not in n)
    g=[(q,n) for q,n in ZP if p in '/'+html.unescape(n.split('/')[-1])];assert len(g)==1,(p,[n for _,n in g]);return g[0][0].read(g[0][1])
LD={}
def load(p):
    if p not in LD: f=find(p);b=isinstance(f,bytes);LD[p]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-' if b else f,'-ac','2','-ar',str(SR),'-f','f32le','-'],input=f if b else None,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
    return LD[p]
def onsets(x,gap=.06,th=.35,k=1.8):
    w=SR//200;e=np.abs(x[:len(x)//w*w]).max(1).reshape(-1,w).max(1);m=e.max();t=[]
    for i in range(len(e)):
        if e[i]>th*m and e[i]>k*e[max(0,i-4):max(1,i-1)].max() and (not t or i/200-t[-1]>gap): t.append(i/200)
    return t or (onsets(x,gap,th,1.3) if k>1.3 else t) # плотная перегруженная очередь (AKSD0813): провалы между выстрелами мелкие
def rs(x,r):
    i=np.arange(int(len(x)/r))*r;return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
def filt(x,lo=None,hi=None):
    n=len(x);X=np.fft.rfft(x,2*n,axis=0);f=np.fft.rfftfreq(2*n,1/SR)[:,None]
    if lo: X=X*(1/(1+(f/lo)**4))
    if hi: X=X*(1-1/(1+(f/hi)**4))
    return np.fft.irfft(X,axis=0)[:n]
def pk(x): return x/(np.abs(x).max()+1e-9)
def sat(x,d): return np.tanh(pk(x)*d)/np.tanh(d)
def fade(x,ln,part=.4):
    x=x[:int(ln*SR)].copy();k=int(part*len(x));x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]**2;return x
OLD={}
def old(k): # звук того же калибра, уже собранный из freesound: подмешивается к новой записи
    if not OLD:
        for n in ('tark','extra'): OLD.update(re.findall(r'"(\w+)": "([^"]+)"',open(os.path.join(HERE,'..','src',f'range-{n}.js'),encoding='utf8').read()))
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','2','-ar',str(SR),'-f','f32le','-'],input=base64.b64decode(OLD[k]),capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
    return x[max(0,int(np.argmax(np.abs(x).max(1)>.2*np.abs(x).max()))-60):]
def env(x,hold,dec): t=np.arange(len(x))/SR;return x*np.exp(-np.maximum(0,t-hold)/dec)[:,None]
def mix(ln,*L): # [звук, громкость]; начала совмещены
    o=np.zeros((int(ln*SR),2))
    for x,g in L: n=min(len(o),len(x));o[:n]+=pk(x[:n])*g
    return o
def enc(x,br):
    return base64.b64encode(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,'-f','mp3','-'],input=(x*.95).astype(np.float32).tobytes(),capture_output=True,check=True).stdout).decode()
# выстрел из файла: n — который по счёту (-1 — последний в очереди, за ним слышен весь раскат)
def shot(p,n,ln,r=1,gap=None): # gap — короче этого промежутка вторая вспышка считается эхом
    x=load(p);t=onsets(x,gap or (.06 if n<0 else 1));a=t[min(n,len(t)-1)] if n>=0 else t[-1]
    w=np.abs(x[max(0,int((a-.01)*SR)):int((a+.03)*SR)]).max(1);on=max(0,int((a-.01)*SR))+int(np.argmax(w>.25*w.max()))
    y=x[max(0,on-60):on+int(ln*r*SR)].copy();y[:40]*=np.linspace(0,1,40)[:,None];return filt(rs(y,r),hi=35)
AK,AKF='AKSD0813','AKSD0854';SVD,SVF='SVD Dragunov 7.62_54R DESIGNED','SVD Dragunov 7.62_54R SOURCE Single';MN,MNM,MNF='MN0104','MN0115','MNSD0315'
SG,SGT,SGF='Saiga 12 Cal.12 SOURCE Single','Saiga 12 Cal.12 DESIGNED Single','SAIGA-12_12g_solid_slug_55m';M5,M5F='HK_MP5_9mm_2m','HK_MP5_9mm_75m';AM,AMF='AKM_7.62x39mm_1m','AKM_7.62x39mm_55m'
# ствол: вблизи (файл, номер выстрела), раскат, издали (None — остаётся прежний), скорость, насыщение, сколько новой записи и прежней, срез низа новой
G={
'ak74':((AK,-1),(AKF,-1),('AK0405',-1),1,1.5,.7,.8,110),'aks74u':((AK,-1),(AKF,-1),('AK0405',-1),1.05,2,.8,.7,110),'rpk':((AK,-1),(AKF,-1),('AK0405',-1),.95,1.7,.8,.7,85),
'akm':((AM,-1),None,(AMF,-1),1,1.8,1,.45,0),
'svd':((SVD,0),None,None,1,1.5,.6,.9,0),'mosin':((MN,1),(MNM,1),(MNF,0),1,1.8,1,.4,0),'pkm':((MN,2),None,(MNF,0),1.04,2.4,.7,.8,0),
'saiga':((SG,1),None,None,1,1.6,.7,.8,60),'mp5':((M5,-1),None,None,1,1.6,.7,.8,0),
# той же модели нет — тот же патрон; 9x18 нет вовсе, ближайший 9x19
'm16':(('HK_416_5.56mm_1m',-1,.15),None,('G36C_5.56mm_50m',-1,.15),1,1.7,.8,.6,0),'sks':((AM,-1,.15),None,(AMF,-1,.15),.97,1.6,.7,.7,0),
'pm':(('SIG_P229_9mm_1m',-1,.15),None,('SIG_P229_9mm_50m',-1,.15),1.04,1.5,.7,.7,0),'aps':(('Beretta_93R_9mm_1m',-1),None,('Beretta_93R_9mm_25m',-1),1,1.6,.8,.5,0),
'kedr':(('Vz61_Scorpion_9mm_1.5m',-1),None,('Vz61_Scorpion_9mm_50m',-1),1,1.7,.8,.5,0),'bizon':(('/Uzi_9mm_1m',-1,.08),None,('/Uzi_9mm_75m',-1,.08),.97,1.7,.8,.5,0),
'ump':(('M3_Submachine_Grease_Gun_.45cal_0.3m',-1,.1),None,('M3_Submachine_Grease_Gun_.45cal_300m',-1,.1),1,1.6,.8,.5,0),
'deagle':(('M29_.44_Magnum_1.5m',-1,.15),None,None,.95,1.7,.7,.8,0),
'mp133':(('SPAS-12_12g_solid_slug_1m',-1,.15),None,('SPAS-12_12g_solid_slug_50m',-1,.15),1,1.7,.8,.6,0),
'toz':(('SPAS-12_12g_solid_slug_1m',0,.15),None,('SPAS-12_12g_solid_slug_50m',0,.15),.94,1.7,.7,.7,0),
'obrez':(('USAS-12_12g_solid_slug_1m',-1,.15),None,('USAS-12_12g_solid_slug_55m',-1,.15),.95,2.2,.8,.6,0)}
# глушитель: настоящие записи винтовки Sako TRG (.308) и карабина «Де Лизл» (.45)
TR,DL='TRG_silencer_1m','De_Lisle_Carbine_.45ACP_suppressed_1m'
Q={'ak74':(TR,1.1),'aks74u':(TR,1.16),'akm':(TR,1),'m16':(TR,1.12),'sks':(TR,1),'svd':(TR,.97),'mosin':(TR,.95),'val':(DL,.92),'ump':(DL,1)}
def info(k,o):
    X=np.abs(np.fft.rfft(o.mean(1)))**2;f=np.fft.rfftfreq(len(o),1/SR);s=X.sum();b=[round(100*X[(f>=p)&(f<q)].sum()/s) for p,q in((0,150),(150,500),(500,1500),(1500,5000),(5000,20000))]
    L=lambda a,c:round(20*np.log10(np.sqrt((o[int(a*SR):int(c*SR)]**2).mean())+1e-6));print(f'{k:12} {len(o)/SR:.2f}s {b} 0-30 {L(0,.03)} 30-100 {L(.03,.1)} 100-250 {L(.1,.25)} 250-500 {L(.25,.5)}')
if __name__=='__main__':
    A={}
    for p in sorted({s[0] for g in G.values() for s in g[:3] if s}|{TR,DL}): x=load(p);print(p,f'{len(x)/SR:.1f}s peak {np.abs(x).max():.2f}',[round(t,2) for t in onsets(x)][:24])
    for k,(n,t,x,r,d,gn,go,hp) in G.items():
        a=shot(n[0],n[1],.62,r,*n[2:]);a=env(filt(a,hi=hp) if hp else a,.1,.13);a=mix(.62,(a,gn),(old(f't_{k}_n0'),go));o=pk(sat(a,d)+.3*pk(a));o=fade(o,.62,.5);A[f't_{k}_n0']=enc(o,'128k');info(k+' n',o)
        if t: z=shot(t[0],t[1],2.4,r,*t[2:]);q=int(.06*SR);z[:q]*=np.linspace(0,1,q)[:,None]**2;z=fade(pk(filt(z,hi=60)),2.4,.6);A[f't_{k}_t0']=enc(z,'96k');info(k+' t',z)
        if x: f=fade(sat(shot(x[0],x[1],2.5,r,*x[2:]),1.3),2.5,.6);A[f't_{k}_x0']=enc(f,'80k');info(k+' x',f)
    for k,(p,r) in Q.items(): o=mix(.7,(env(shot(p,1,.7,r),.03,.09),.8),(old(f'sa_{k}_n0'),.7));o=fade(pk(sat(o,1.3)),.7,.6);A[f'sc_{k}_n0']=enc(o,'112k');info(k+' sup',o)
    f=os.path.join(HERE,'..','src','range-sonniss.js')
    with open(f,'w',encoding='utf8',newline='\n') as h:
        h.write('// Выстрелы тира, собранные из наборов Sonniss GDC (tools/range_sonniss.py). Заменяют звуки из range-tark.js и range-extra.js.\n')
        h.write('for (const k of '+json.dumps([k[:-1]+c for k in A if k[:2]=='t_' and k[-2:]=='n0' for c in '12'])+') delete RANGE_DATA[k];\nObject.assign(RANGE_DATA, {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in A.items())+'\n});\n')
    print(len(A),os.path.getsize(f)//1024,'KB')
