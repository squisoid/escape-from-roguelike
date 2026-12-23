# Собирает src/sfx-data.js: режет записи, поднимает низы у выстрелов, ровняет громкость, пакует в MP3 (нужны ffmpeg и numpy).
# Запуск: python3 tools/cut_sfx.py ПАПКА — в ней распакованные архивы из CREDITS.md (lib, sg, foley, misc, cc, bang, boom, fs).
import subprocess,numpy as np,os,base64,json,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
D=os.path.join(sys.argv[1],'');TMP=tempfile.mkdtemp();L=D+'lib/Prepared SFX Library/';F=D+'foley/DailySounds_Real_Foley_SFX_CC-BY/WAV/DailySounds_';SR=44100
# name: file, start, length, fade, kind (g=gunshot), kbps
C={}
# выстрел: ближняя запись (удар) и хвост улицы из дальней. Каналы — разные микрофоны, поэтому берётся ОДИН: сумма двух смазывает удар
def shot(n,near,ch,ts,far,fch,ft,ln,low=0,tail=-26):
    for i,t in enumerate(ts): C[f'{n}{i}']=(L+near,t-.02,ln,'g',ch,L+far,ft-.02,fch,low,tail)
for i in (0,1): # левый и правый канал — два варианта одного выстрела; эти записи яркие и плотные сами по себе
    C[f'ak{i}']=(D+'fs/157900_2801073-hq.mp3',0,.58,'k',i,0) # настоящий АК-74У, freesound.org/s/157900
    C[f'akm{i}']=(D+'fs/520934_773642-hq.mp3',1.09,.8,'k',i,4) # АК-47, freesound.org/s/520934
shot('svd','Mosin Nagant/M_21P.wav',0,[5.01,9.15],'Mosin Nagant/M_26P.wav',0,1.13,1.6,5,-22)
shot('sks','SKS/U_14P.wav',0,[6.75,13.29],'SKS/U_19P.wav',0,2.61,1.2,4,-24)
shot('pm','Bersa/F_47P.wav',0,[.33,4.40],'Bersa/F_41P.wav',0,.43,.7,2,-29)
shot('aps','Walther PPQ/X_39P.wav',0,[1.40,10.66],'Walther PPQ/X_31P.wav',0,1.08,.7,3,-29)
shot('smg','Carl Gustav M45/G_31P.wav',0,[.31,3.50],'Walther PPQ/X_31P.wav',1,1.08,.6,1,-30)
shot('pump','Nova/O_21P.wav',0,[.43,3.46],'Nova/O_17P.wav',0,.69,1.4,4,-23)
shot('dbl','CD/H_21P.wav',0,[.46,3.07],'CD/H_16P.wav',0,.60,1.4,4,-23)
def s(n,f,a,l): C[n]=(f,a,l,'s')
s('magout',D+'misc/assaultriflereload1_0.wav',.20,.40);s('magin',D+'misc/assaultriflereload1_0.wav',.98,.2);s('bolt',D+'misc/assaultriflereload1_0.wav',1.18,.36)
s('pmagout',D+'misc/reload.wav',.05,.4);s('pmagin',D+'misc/reload.wav',.55,.35);s('slide',D+'misc/reload.wav',.98,.5)
s('shell0',D+'sg/ShotgunSounds/Subsequent Shells.mp3',.62,.72);s('rack',D+'sg/ShotgunSounds/Rack.mp3',.55,.56)
s('pumpact',F+'Shotgun_Pump.wav',.05,.6)
s('dry',D+'cc/switch_01.ogg',0,.12)
s('brass0',F+'Bullet_Shell_Drop_on_Concrete.wav',.22,.3);s('brass1',F+'Bullet_Shell_Drop_on_Concrete.wav',.53,.22);s('brass2',F+'Bullet_Shell_Drop_on_Concrete.wav',.75,.6)
s('hull0',F+'Shotgun_Shells_Falling.wav',.27,.28)
for i,f in enumerate(['metal_02','metal_11','metal_06']): s(f'metal{i}',D+f'cc/{f}.ogg',[0,.06,.04][i],.4)
for i,f in enumerate(['hit_01','hit_02','slam_04']): s(f'stone{i}',D+f'cc/{f}.ogg',0,.28)
for i,f in enumerate(['wooden_02','wooden_03']): s(f'wood{i}',D+f'cc/{f}.ogg',[.04,.02][i],.35)
s('glass0',D+'cc/glass_01.ogg',0,.36)
s('flesh0',D+'cc/hit_03.ogg',0,.3);s('flesh1',D+'cc/hit_04.ogg',.05,.3)
C['boom0']=(D+'boom/explosions/explode.wav',0,1.6,'b');C['boom1']=(D+'bang/cannon_02.ogg',0,1.1,'b')
def load(f,ch=None): # ch — номер канала, без него — моно
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*(['-ac','1'] if ch is None else []),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32)
    return x if ch is None else x.reshape(-1,2)[:,ch]
def bright(x,db): # верха: плавный подъём от 1,5 кГц
    X=np.fft.rfft(x,len(x)*2);fr=np.fft.rfftfreq(len(x)*2,1/SR);h=(fr/2600)**2;X*=1+(10**(db/20)-1)*h/(1+h);return np.fft.irfft(X)[:len(x)]
def dense(x,k): # тело выстрела плотнее: тихое подтягивается к громкому (k — насколько), пик остаётся
    w=int(.012*SR);e=np.sqrt(np.convolve(x**2,np.hanning(w)/np.hanning(w).sum(),'same'))+1e-4;g=np.minimum((e/e.max())**-k,6);t=np.arange(len(x))/SR
    return x*(1+(g-1)*np.exp(-np.maximum(0,t-.12)/.12))
def onset(x): return int(np.argmax(np.abs(x)>.25*np.abs(x).max()))
def shelf(x,f,db): # простая полка низов через БПФ
    X=np.fft.rfft(x,len(x)*2);fr=np.fft.rfftfreq(len(x)*2,1/SR);X*=1+(10**(db/20)-1)/(1+(fr/f)**4);return np.fft.irfft(X)[:len(x)]
def make(kv):
    n,(f,a,l,k,*g)=kv;N=int(l*SR);x=load(f,g[0] if g else None)[int(a*SR):][:N].astype(float);x-=x.mean()
    p0=np.abs(x).max(); t=np.arange(N)/SR
    if k=='g':
        _,ff,ft,fc,low,tail=g; x/=p0; o=onset(x)
        y=load(ff,fc)[int(ft*SR):][:N].astype(float); y=np.pad(y-y.mean(),(0,N-len(y))); y=np.roll(y,o-onset(y))
        y*=np.clip((t-o/SR-.03)/.06,0,1)**2; w=slice(o+int(.09*SR),o+int(.3*SR))
        x+=y*10**(tail/20)/np.sqrt((y[w]**2).mean()) # хвост на заданной громкости, дБ
        x=bright(dense(shelf(x,130,low+3),.5),9); x/=np.abs(x).max(); x=np.tanh(x*2.6)/np.tanh(2.6) # только подрезает самый пик
    if k=='k': x=shelf(x,130,g[1]); x/=np.abs(x).max(); x=np.tanh(x*1.4)/np.tanh(1.4)
    if k=='b': x=shelf(x,140,4);x/=np.abs(x).max();x=np.tanh(x*2.4)/np.tanh(2.4)
    x/=np.abs(x).max(); on=max(0,(onset(x) if k in 'gk' else int(np.argmax(np.abs(x)>.06)))-(66 if k in 'gk' else 40)); x=x[on:]
    N=len(x);t=np.arange(N)/N; env=np.where(t>.45,np.cos((t-.45)/.55*np.pi/2)**1.5,1.) if k!='s' else np.minimum(1,(1-t)/.2)
    x*=env; x[:20]*=np.linspace(0,1,20); x*=.95/np.abs(x).max()
    o=f'{TMP}/{n}.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','128k' if k in 'gk' else '64k',o],input=x.astype(np.float32).tobytes(),check=True)
    r=lambda q:20*np.log10(np.sqrt((q**2).mean())+1e-9)
    return n,os.path.getsize(o),f'{N/SR:.2f}s src_pk={p0:.2f} rms200={r(x[:8820]):.1f} rms400+={r(x[17640:]) if N>18000 else 0:.1f}'
with ThreadPoolExecutor(4) as p: R=list(p.map(make,C.items()))
for r in R: print(*r)
print(sum(r[1] for r in R))
b=json.dumps({n:base64.b64encode(open(f'{TMP}/{n}.mp3','rb').read()).decode() for n in C},indent=0)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','sfx-data.js'),'w').write('// Записи настоящего оружия и предметов: MP3 в base64, чтобы звук работал и при открытии index.html с диска.\n// Собирает tools/cut_sfx.py, авторы и лицензии — в CREDITS.md и SFX_CREDITS (src/sfx.js).\nconst SFX_DATA = '+b+';\n')
