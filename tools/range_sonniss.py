# Собирает src/range-sonniss.js для звукового тира из бесплатных наборов Sonniss GDC (папка sonniss-guns от get-sonniss.bat).
# Запуск: python tools/range_sonniss.py <папка sonniss-guns>. Нужны ffmpeg и numpy. Исходные файлы в репозиторий не кладём: лицензия не даёт раздавать их как звуки.
import sys,os,glob,json,base64,subprocess,numpy as np
SR=44100;D=sys.argv[1];HERE=os.path.dirname(os.path.abspath(__file__))
def find(p):
    g=[f for f in glob.glob(os.path.join(glob.escape(D),'*.wav')) if p in os.path.basename(f)];assert len(g)==1,(p,len(g));return g[0]
LD={}
def load(p):
    if p not in LD: LD[p]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',find(p),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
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
def enc(x,br):
    return base64.b64encode(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,'-f','mp3','-'],input=(x*.95).astype(np.float32).tobytes(),capture_output=True,check=True).stdout).decode()
# выстрел из файла: n — который по счёту (-1 — последний в очереди, за ним слышен весь раскат)
def shot(p,n,ln,r=1):
    x=load(p);t=onsets(x);a=t[min(n,len(t)-1)] if n>=0 else t[-1]
    w=np.abs(x[max(0,int((a-.01)*SR)):int((a+.03)*SR)]).max(1);on=max(0,int((a-.01)*SR))+int(np.argmax(w>.25*w.max()))
    y=x[max(0,on-60):on+int(ln*r*SR)].copy();y[:40]*=np.linspace(0,1,40)[:,None];return filt(rs(y,r),hi=35)
AK,AKF='AKSD0813','AKSD0854';SVD,SVF='SVD Dragunov 7.62_54R DESIGNED','SVD Dragunov 7.62_54R SOURCE Single';MN,MNM,MNF='MN0104','MN0115','MNSD0315'
SG,SGT,SGF='Saiga 12 Cal.12 SOURCE Single','Saiga 12 Cal.12 DESIGNED Single','SAIGA-12_12g_solid_slug_55m';M5,M5F='HK_MP5_9mm_2m','HK_MP5_9mm_75m';AM,AMF='AKM_7.62x39mm_1m','AKM_7.62x39mm_55m'
# ствол: вблизи (файл, номер выстрела), раскат, издали, скорость, насыщение
G={
'ak74':((AK,-1),(AKF,-1),('AK0405',-1),1,1.6),'aks74u':((AK,-1),(AKF,-1),('AK0405',-1),1.05,2.2),'rpk':((AK,-1),(AKF,-1),('AK0405',-1),.95,1.8),
'akm':((AM,-1),(AMF,-1),(AMF,-1),1,1.8),
'svd':((SVD,0),(SVF,1),(SVF,2),1,1.3),'mosin':((MN,1),(MNM,1),(MNF,0),1,1.8),'pkm':((SVD,0),(SVF,1),(MNF,0),.96,2.2),
'saiga':((SG,1),(SGT,0),(SGF,-1),1,1.6),'mp5':((M5,-1),(M5F,-1),(M5F,-1),1,1.6)}
# глушитель: настоящие записи винтовки Sako TRG (.308) и карабина «Де Лизл» (.45)
TR,DL='TRG_silencer_1m','De_Lisle_Carbine_.45ACP_suppressed_1m'
Q={'ak74':(TR,1.1),'aks74u':(TR,1.16),'akm':(TR,1),'m16':(TR,1.12),'sks':(TR,1),'svd':(TR,.97),'mosin':(TR,.95),'val':(DL,.92),'ump':(DL,1)}
def info(k,o):
    X=np.abs(np.fft.rfft(o.mean(1)))**2;f=np.fft.rfftfreq(len(o),1/SR);s=X.sum();b=[round(100*X[(f>=p)&(f<q)].sum()/s) for p,q in((0,150),(150,500),(500,1500),(1500,5000),(5000,20000))]
    L=lambda a,c:round(20*np.log10(np.sqrt((o[int(a*SR):int(c*SR)]**2).mean())+1e-6));print(f'{k:12} {len(o)/SR:.2f}s {b} 0-30 {L(0,.03)} 30-100 {L(.03,.1)} 100-250 {L(.1,.25)} 250-500 {L(.25,.5)}')
if __name__=='__main__':
    A={}
    for p in sorted({s[0] for g in G.values() for s in g[:3]}|{TR,DL}): x=load(p);print(p,f'{len(x)/SR:.1f}s peak {np.abs(x).max():.2f}',[round(t,2) for t in onsets(x)][:24])
    for k,(n,t,x,r,d) in G.items():
        a=shot(*n,.62,r);o=pk(sat(a,d)+.25*pk(a));o=fade(o,.62,.5);A[f't_{k}_n0']=enc(o,'128k');info(k+' n',o)
        z=shot(*t,2.4,r);q=int(.06*SR);z[:q]*=np.linspace(0,1,q)[:,None]**2;z=fade(pk(filt(z,hi=60)),2.4,.6);A[f't_{k}_t0']=enc(z,'96k');info(k+' t',z)
        f=fade(sat(shot(*x,2.5,r),1.3),2.5,.6);A[f't_{k}_x0']=enc(f,'80k');info(k+' x',f)
    for k,(p,r) in Q.items(): o=fade(sat(shot(p,1,.7,r),1.2),.7,.6);A[f'sa_{k}_n0']=enc(o,'112k');info(k+' sup',o)
    f=os.path.join(HERE,'..','src','range-sonniss.js')
    with open(f,'w',encoding='utf8',newline='\n') as h:
        h.write('// Выстрелы тира, собранные из наборов Sonniss GDC (tools/range_sonniss.py). Заменяют звуки из range-tark.js и range-extra.js.\n')
        h.write('for (const k of '+json.dumps([k[:-1]+c for k in A if k[-2:]=='n0' for c in '12'])+') delete RANGE_DATA[k];\nObject.assign(RANGE_DATA, {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in A.items())+'\n});\n')
    print(len(A),os.path.getsize(f)//1024,'KB')
